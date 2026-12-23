<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\Audit;
use App\Modules\Assessments\Services\QuestionSchema;
use App\Modules\Assessments\Services\ResultPrivacy;
use App\Modules\Assessments\Services\TemplateAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AssessmentController extends Controller
{
    // `identified` is not offered until attribution is implemented end to end.
    private const MODES = ['anonymous_visible_membership', 'fully_anonymous'];

    private const BEFORE_PUBLISHING = [
        'controller_name' => 'Say who is asking before publishing.',
        'controller_contact' => 'Give a contact address before publishing.',
        'retention_days' => 'Set how many days answers are kept before publishing.',
        'consent_notice' => 'Write a consent notice before publishing.',
    ];

    private function owned(Request $request, string $id): Assessment
    {
        $assessment = Assessment::findOrFail($id);
        abort_unless($assessment->creator_id == $request->user()->id, 403);

        return $assessment;
    }

    public function index(Request $request)
    {
        $filters = $request->validate(['q' => ['nullable', 'string', 'max:200'], 'status' => ['nullable', Rule::in(['draft', 'scheduled', 'published', 'closed', 'archived'])],
            'mode' => ['nullable', Rule::in(['identified', 'anonymous_visible_membership', 'fully_anonymous'])],
            'execution_mode' => ['nullable', Rule::in(['structured', 'live'])],
            'sort' => ['nullable', Rule::in(['newest', 'responses', 'title', 'closing'])], 'per_page' => ['nullable', 'integer', 'min:1', 'max:50']]);
        $query = Assessment::where('creator_id', $request->user()->id)->with('configuration')->withCount('questions');
        if (! empty($filters['q'])) {
            $query->whereLike('title', '%'.$filters['q'].'%');
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['execution_mode'])) {
            $query->where('execution_mode', $filters['execution_mode']);
        }
        if (! empty($filters['mode'])) {
            $query->where('participation_mode', $filters['mode']);
        }
        match ($filters['sort'] ?? 'newest') {
            'responses' => $query->orderByDesc('accepted_responses_count'), 'title' => $query->orderBy('title'),
            'closing' => $query->orderBy('ends_at'), default => $query->latest(),
        };
        $page = $query->paginate($filters['per_page'] ?? 20)->toArray();
        $page['summary'] = Assessment::where('creator_id', $request->user()->id)
            ->selectRaw('count(*) as total, coalesce(sum(accepted_responses_count), 0) as responses')
            ->first()->only(['total', 'responses']);

        return response()->json($page);
    }

    public function store(Request $request, QuestionSchema $schema)
    {
        abort_if($request->user()->needsEmailVerification(), 403);
        $data = $request->validate(['title' => ['required', 'string', 'max:200'], 'description' => ['nullable', 'string', 'max:10000'],
            'execution_mode' => ['sometimes', Rule::in(['structured', 'live'])],
            'participation_mode' => ['required', Rule::in(self::MODES)],
            'template_version_id' => ['nullable', 'uuid']]);
        $item = DB::transaction(function () use ($data, $request, $schema) {
            $snapshot = null;
            if (! empty($data['template_version_id'])) {
                $version = DB::table('template_versions')->join('templates', 'templates.id', '=', 'template_versions.template_id')
                    ->where('template_versions.id', $data['template_version_id'])->select(['templates.creator_id', 'templates.scope', 'templates.organization_id', 'template_versions.snapshot_json'])->first();
                abort_unless($version && app(TemplateAccess::class)->view($request->user(), $version), 404);
                $snapshot = json_decode($version->snapshot_json, true, flags: JSON_THROW_ON_ERROR);
                $schema->validateSections($snapshot['sections'] ?? []);
            }
            $base = Str::limit(Str::slug($data['title']) ?: 'assessment', 75, '');
            $item = Assessment::create($data + ['creator_id' => $request->user()->id, 'slug' => $base.'-'.Str::lower(Str::random(12)), 'status' => 'draft']);
            $item->configuration()->create([]);
            if ($snapshot) {
                $ids = [];
                foreach ($snapshot['sections'] as $si => $section) {
                    $new = $item->sections()->create(['title' => $section['title'], 'description' => $section['description'] ?? null, 'display_order' => $si]);
                    foreach ($section['questions'] ?? [] as $qi => $question) {
                        $rule = $question['visibility_rule'] ?? null;
                        if (isset($rule['question_id'])) {
                            $rule['question_id'] = $ids[$rule['question_id']] ?? null;
                        }
                        $created = $item->questions()->create(Arr::only($question, ['title', 'question_type', 'required', 'config_json', 'weight'])
                            + ['section_id' => $new->id, 'display_order' => $qi, 'visibility_rule' => $rule]);
                        if (isset($question['id'])) {
                            $ids[$question['id']] = $created->id;
                        }
                    }
                }
            }

            return $item;
        });

        return response()->json($item->load('configuration'), 201);
    }

    public function show(Request $request, string $id)
    {
        return response()->json($this->owned($request, $id)->load(['configuration', 'sections.questions']));
    }

    public function update(Request $request, string $id)
    {
        $data = $request->validate(['version' => ['required', 'integer', 'min:1'], 'title' => ['sometimes', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:10000'], 'participation_mode' => ['sometimes', Rule::in(self::MODES)],
            'execution_mode' => ['sometimes', Rule::in(['structured', 'live'])], 'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'], 'configuration' => ['sometimes', 'array'],
            'configuration.response_capacity' => ['nullable', 'integer', 'min:1'], 'configuration.participant_capacity' => ['nullable', 'integer', 'min:1'],
            'configuration.min_group_size' => ['sometimes', 'integer', 'min:3'], 'configuration.comment_min_group_size' => ['sometimes', 'integer', 'min:3'],
            'configuration.consent_notice' => ['nullable', 'string', 'max:10000'],
            'configuration.retention_days' => ['nullable', 'integer', 'min:1', 'max:3650'],
            'configuration.controller_name' => ['nullable', 'string', 'max:200'], 'configuration.controller_contact' => ['nullable', 'string', 'max:200'],
            'configuration.e2ee_enabled' => ['sometimes', 'boolean'], 'configuration.scoring_enabled' => ['sometimes', 'boolean'],
            'configuration.allow_email_receipt' => ['sometimes', 'boolean']]);

        return DB::transaction(function () use ($request, $id, $data) {
            $item = $this->owned($request, $id);
            $item = Assessment::whereKey($item->id)->lockForUpdate()->firstOrFail();
            abort_if($item->version != $data['version'], 409);
            // Stored times have no offset, so convert before comparing or saving.
            foreach (['starts_at', 'ends_at'] as $field) {
                if (! empty($data[$field])) {
                    $data[$field] = Carbon::parse($data[$field])->utc();
                }
            }
            abort_if($item->status !== 'draft' && (isset($data['participation_mode']) || isset($data['execution_mode']) || isset($data['configuration']['e2ee_enabled'])), 409);
            $start = array_key_exists('starts_at', $data) ? $data['starts_at'] : $item->starts_at;
            $end = array_key_exists('ends_at', $data) ? $data['ends_at'] : $item->ends_at;
            abort_if($start && $end && Carbon::parse($end)->lte(Carbon::parse($start)), 422);
            $config = Arr::only($data['configuration'] ?? [], ['response_capacity', 'participant_capacity', 'min_group_size', 'comment_min_group_size', 'consent_notice', 'e2ee_enabled', 'scoring_enabled', 'retention_days', 'allow_email_receipt', 'controller_name', 'controller_contact']);
            // Participants were told these, so a published assessment cannot go without them.
            foreach (['controller_name', 'controller_contact', 'retention_days'] as $field) {
                abort_if($item->status !== 'draft' && array_key_exists($field, $config) && blank($config[$field]) && filled($item->configuration->$field), 422,
                    'Who is asking, their contact and the retention period cannot be removed after publishing.');
            }
            foreach (['min_group_size', 'comment_min_group_size'] as $field) {
                abort_if($item->status !== 'draft' && isset($config[$field]) && $config[$field] < $item->configuration->$field, 409);
            }
            abort_if(isset($config['response_capacity']) && $config['response_capacity'] < $item->accepted_responses_count, 422);
            abort_if(isset($config['participant_capacity']) && $config['participant_capacity'] < $item->issued_credentials_count, 422);
            $this->keepAgreedTerms($item, $data, $config);
            unset($data['configuration'], $data['version']);
            $item->update($data + ['version' => $item->version + 1]);
            if ($config) {
                $item->configuration()->update($config);
            }

            return response()->json($item->fresh('configuration'));
        });
    }

    /** What people agreed to when answering cannot change underneath them, and released results stay closed. */
    private function keepAgreedTerms(Assessment $item, array $data, array $config): void
    {
        // The builder sends times to the minute.
        $minute = fn ($time) => $time ? Carbon::parse($time)->startOfMinute()->getTimestamp() : null;
        $changed = fn (string $field) => array_key_exists($field, $data) && $minute($data[$field]) !== $minute($item->$field);
        $answered = $item->accepted_responses_count > 0;
        abort_if(($changed('starts_at') || $changed('ends_at')) && ($item->status === 'closed' ||
            ($answered && app(ResultPrivacy::class)->answeringEnded($item))), 409);
        if (! $answered) {
            return;
        }
        abort_if($changed('starts_at'), 409);
        abort_if($changed('ends_at') && ! empty($data['ends_at']) && (! $item->ends_at || $data['ends_at']->lt($item->ends_at)), 409);
        // The contact may still be corrected, so people can reach someone.
        abort_if(array_key_exists('controller_name', $config) && filled($item->configuration->controller_name)
            && $config['controller_name'] !== $item->configuration->controller_name, 409);
        foreach (['consent_notice', 'scoring_enabled', 'retention_days'] as $term) {
            abort_if(array_key_exists($term, $config) && $config[$term] != $item->configuration->$term, 409);
        }
    }

    public function publish(Request $request, string $id)
    {
        return DB::transaction(function () use ($request, $id) {
            $item = $this->owned($request, $id);
            $item = Assessment::whereKey($item->id)->lockForUpdate()->firstOrFail();
            abort_if($item->status !== 'draft', 409);
            abort_unless(in_array($item->participation_mode, self::MODES, true), 422);
            $config = $item->configuration;
            abort_unless($item->questions()->exists(), 422, 'Add at least one question before publishing.');
            $missing = [];
            foreach (self::BEFORE_PUBLISHING as $field => $message) {
                if (blank($config->$field)) {
                    $missing["configuration.$field"] = $message;
                }
            }
            if ($missing) {
                throw ValidationException::withMessages($missing);
            }
            if ($config->e2ee_enabled) {
                abort_if($item->questions()->where('question_type', 'file_attachment')->exists(), 422, 'Encrypted attachment uploads are unavailable.');
                $key = DB::table('user_encryption_keys')->where('user_id', $item->creator_id)->where('is_active', true)->first();
                abort_unless($key, 422);
                $config->update(['encryption_key_version' => $key->key_version, 'encryption_public_key' => $key->public_key_b64]);
            }
            $item->update(['status' => $item->starts_at?->isFuture() ? 'scheduled' : 'published', 'published_at' => now(), 'version' => $item->version + 1]);
            Audit::record($request->user()->id, 'assessment.publish', $item->id);

            return response()->json($item->fresh('configuration'));
        });
    }

    public function close(Request $request, string $id)
    {
        return DB::transaction(function () use ($request, $id) {
            $item = $this->owned($request, $id);
            $updated = Assessment::whereKey($id)->whereIn('status', ['published', 'scheduled'])->update(['status' => 'closed', 'closed_at' => now(), 'version' => DB::raw('version + 1')]);
            abort_unless($updated, 409);
            Audit::record($request->user()->id, 'assessment.close', $item->id);

            return response()->json($item->fresh());
        });
    }

    public function destroy(Request $request, string $id)
    {
        $item = $this->owned($request, $id);
        abort_if($item->accepted_responses_count > 0 && $request->input('confirm_title') !== $item->title, 409);
        DB::transaction(function () use ($item) {
            Assessment::whereKey($item->id)->whereIn('status', ['published', 'scheduled'])->update(['status' => 'closed', 'closed_at' => now()]);
            $item->delete();
        });

        return response()->noContent();
    }

    public function duplicate(Request $request, string $id)
    {
        $source = $this->owned($request, $id)->load(['configuration', 'sections.questions']);
        $copy = DB::transaction(function () use ($source) {
            $copy = Assessment::create(['creator_id' => $source->creator_id, 'template_version_id' => $source->template_version_id, 'title' => Str::limit($source->title.' (copy)', 200, ''),
                'slug' => Str::lower(Str::random(24)), 'description' => $source->description, 'execution_mode' => $source->execution_mode,
                'participation_mode' => $source->participation_mode, 'status' => 'draft']);
            $copy->configuration()->create($source->configuration->only(['response_capacity', 'participant_capacity', 'max_attempts', 'timer_seconds', 'allow_incomplete_submission', 'allow_email_receipt', 'e2ee_enabled', 'min_group_size', 'comment_min_group_size', 'consent_notice', 'scoring_enabled', 'settings_json', 'retention_days', 'controller_name', 'controller_contact']));
            $ids = [];
            foreach ($source->sections as $section) {
                $new = $copy->sections()->create($section->only(['title', 'description', 'display_order']));
                foreach ($section->questions as $question) {
                    $rule = $question->visibility_rule;
                    if (isset($rule['question_id'])) {
                        $rule['question_id'] = $ids[$rule['question_id']] ?? null;
                    }
                    $created = $copy->questions()->create($question->only(['title', 'question_type', 'display_order', 'required', 'config_json', 'weight', 'source_question_id']) + ['section_id' => $new->id, 'visibility_rule' => $rule]);
                    $ids[$question->id] = $created->id;
                }
            }

            return $copy;
        });

        return response()->json($copy->load('configuration'), 201);
    }

    public function sections(Request $request, string $id, QuestionSchema $schema)
    {
        $item = $this->owned($request, $id);
        $data = $request->validate(['version' => ['required', 'integer'], 'sections' => ['required', 'array', 'max:100'],
            'sections.*.title' => ['required', 'string', 'max:200'], 'sections.*.description' => ['nullable', 'string'],
            'sections.*.questions' => ['array', 'max:200'], 'sections.*.questions.*.id' => ['sometimes', 'string', 'max:64', 'distinct'],
            'sections.*.questions.*.title' => ['required', 'string', 'max:500'],
            'sections.*.questions.*.question_type' => ['required', 'string'], 'sections.*.questions.*.required' => ['sometimes', 'boolean'],
            'sections.*.questions.*.source_question_id' => ['nullable', 'uuid'],
            'sections.*.questions.*.config_json' => ['nullable', 'array'], 'sections.*.questions.*.visibility_rule' => ['nullable', 'array'],
            'sections.*.questions.*.weight' => ['sometimes', 'numeric', 'min:0', 'max:100']]);
        $schema->validateSections($data['sections']);

        return DB::transaction(function () use ($item, $data) {
            $locked = Assessment::whereKey($item->id)->lockForUpdate()->firstOrFail();
            abort_if($locked->status !== 'draft' || $locked->version != $data['version'], 409);
            $locked->sections()->delete();
            $ids = [];
            foreach ($data['sections'] as $si => $section) {
                $created = $locked->sections()->create(['title' => $section['title'], 'description' => $section['description'] ?? null, 'display_order' => $si]);
                foreach ($section['questions'] ?? [] as $qi => $question) {
                    if (! empty($question['source_question_id'])) {
                        abort_unless(DB::table('question_bank')->where('id', $question['source_question_id'])
                            ->where('creator_id', $locked->creator_id)->whereNull('archived_at')->exists(), 422);
                    }
                    $rule = $question['visibility_rule'] ?? null;
                    if (isset($rule['question_id'])) {
                        $rule['question_id'] = $ids[$rule['question_id']] ?? null;
                    }
                    $new = $locked->questions()->create(['section_id' => $created->id, 'title' => $question['title'],
                        'question_type' => $question['question_type'], 'display_order' => $qi, 'required' => $question['required'] ?? false,
                        'config_json' => $question['config_json'] ?? [], 'visibility_rule' => $rule, 'weight' => $question['weight'] ?? 1,
                        'source_question_id' => $question['source_question_id'] ?? null]);
                    if (isset($question['id'])) {
                        $ids[$question['id']] = $new->id;
                    }
                }
            }
            $locked->increment('version');

            return response()->json($locked->fresh('sections.questions'));
        });
    }
}
