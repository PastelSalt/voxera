<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Modules\Assessments\Services\QuestionSchema;
use App\Modules\Assessments\Services\TemplateAccess;
use App\Modules\Assessments\Services\TemplateSnapshot;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TemplateController extends Controller
{
    private function owned(Request $request, string $id)
    {
        $item = DB::table('templates')->where('id', $id)->first();
        abort_unless($item, 404);
        abort_unless(app(TemplateAccess::class)->view($request->user(), $item), 403);

        return $item;
    }

    private function editable(Request $request, string $id)
    {
        $item = $this->owned($request, $id);
        abort_unless(app(TemplateAccess::class)->edit($request->user(), $item), 403);

        return $item;
    }

    public function index(Request $request)
    {
        $orgs = DB::table('organization_members')->where('user_id', $request->user()->id)->where('status', 'active')->pluck('organization_id');
        $query = DB::table('templates')->where(fn ($q) => $q->where(fn ($p) => $p->where('scope', 'personal')->where('creator_id', $request->user()->id))
            ->orWhere('scope', 'global')->orWhere(fn ($o) => $o->where('scope', 'organization')->whereIn('organization_id', $orgs)));
        if ($request->filled('scope')) {
            $request->validate(['scope' => [Rule::in(['personal', 'organization', 'global'])]]);
            $query->where('scope', $request->input('scope'));
        }
        $request->boolean('archived') ? $query->whereNotNull('archived_at') : $query->whereNull('archived_at');
        if ($request->filled('q')) {
            $query->whereLike('title', '%'.$request->input('q').'%');
        }
        if ($request->filled('category')) {
            $query->where('category', $request->input('category'));
        }

        return response()->json($query->select('templates.*')->selectSub(DB::table('template_versions')->select('version')->whereColumn('template_id', 'templates.id')->orderByDesc('published_at')->limit(1), 'latest_version')->orderByDesc('created_at')->paginate(20));
    }

    public function store(Request $request, QuestionSchema $schema)
    {
        $data = $request->validate(['title' => ['required', 'string', 'max:200'], 'category' => ['nullable', 'string', 'max:100'],
            'scope' => ['sometimes', Rule::in(['personal', 'organization', 'global'])], 'organization_id' => ['nullable', 'uuid'],
            'snapshot_json' => ['sometimes', 'array']]);
        $scope = $data['scope'] ?? 'personal';
        if ($scope === 'global') {
            abort_unless($request->user()->role === 'platform_admin', 403);
        }
        if ($scope === 'organization') {
            abort_unless(in_array(app(TemplateAccess::class)->orgRole($request->user(), $data['organization_id'] ?? null), ['org_admin', 'creator'], true), 403);
        }
        $data['snapshot_json'] = app(TemplateSnapshot::class)->clean($data['snapshot_json'] ?? ['schema_version' => 1, 'sections' => []], $schema);

        return DB::transaction(function () use ($request, $data, $scope) {
            $id = (string) Str::uuid();
            $version = (string) Str::uuid();
            DB::table('templates')->insert(['id' => $id, 'creator_id' => $request->user()->id, 'title' => $data['title'],
                'category' => $data['category'] ?? null, 'scope' => $scope, 'organization_id' => $scope === 'organization' ? $data['organization_id'] : null,
                'created_at' => now(), 'updated_at' => now()]);
            DB::table('template_versions')->insert(['id' => $version, 'template_id' => $id, 'version' => 'v1.0',
                'change_summary' => 'Initial version', 'snapshot_json' => json_encode($data['snapshot_json'], JSON_THROW_ON_ERROR),
                'author_id' => $request->user()->id, 'published_at' => now()]);

            return response()->json(['id' => $id, 'version_id' => $version], 201);
        });
    }

    public function show(Request $request, string $id)
    {
        $item = $this->owned($request, $id);
        $item->versions = DB::table('template_versions')->where('template_id', $id)->orderBy('published_at')->get();
        $item->assessment_usage_count = DB::table('assessments')->whereIn('template_version_id', $item->versions->pluck('id'))->whereNull('deleted_at')->count();

        return response()->json($item);
    }

    public function update(Request $request, string $id)
    {
        $this->editable($request, $id);
        $data = $request->validate(['title' => ['sometimes', 'string', 'max:200'], 'category' => ['nullable', 'string', 'max:100'], 'archived' => ['sometimes', 'boolean'],
            'scope' => ['sometimes', Rule::in(['personal', 'organization', 'global'])], 'organization_id' => ['nullable', 'uuid']]);
        if (isset($data['scope'])) {
            if ($data['scope'] === 'global') {
                abort_unless($request->user()->role === 'platform_admin', 403);
            }
            if ($data['scope'] === 'organization') {
                abort_unless(app(TemplateAccess::class)->orgRole($request->user(), $data['organization_id'] ?? null) === 'org_admin', 403);
            }
            if ($data['scope'] !== 'organization') {
                $data['organization_id'] = null;
            }
        } else {
            unset($data['organization_id']);
        }
        if (array_key_exists('archived', $data)) {
            $data['archived_at'] = $data['archived'] ? now() : null;
            unset($data['archived']);
        }
        DB::table('templates')->where('id', $id)->update($data + ['updated_at' => now()]);

        return $this->show($request, $id);
    }

    public function version(Request $request, string $id, QuestionSchema $schema)
    {
        $this->editable($request, $id);
        $data = $request->validate(['version_bump' => ['required', Rule::in(['minor', 'major'])], 'change_summary' => ['required', 'string', 'max:2000'],
            'snapshot_json' => ['required', 'array']]);
        $data['snapshot_json'] = app(TemplateSnapshot::class)->clean($data['snapshot_json'], $schema);

        return DB::transaction(function () use ($id, $data, $request) {
            DB::table('templates')->where('id', $id)->lockForUpdate()->first();
            $versions = DB::table('template_versions')->where('template_id', $id)->pluck('version');
            $major = 1;
            $minor = 0;
            foreach ($versions as $version) {
                [$a, $b] = array_map('intval', explode('.', ltrim($version, 'v')));
                if ($a > $major || ($a === $major && $b > $minor)) {
                    $major = $a;
                    $minor = $b;
                }
            }
            $name = $data['version_bump'] === 'major' ? 'v'.($major + 1).'.0' : 'v'.$major.'.'.($minor + 1);
            $versionId = (string) Str::uuid();
            DB::table('template_versions')->insert(['id' => $versionId, 'template_id' => $id, 'version' => $name,
                'change_summary' => $data['change_summary'], 'snapshot_json' => json_encode($data['snapshot_json'], JSON_THROW_ON_ERROR),
                'author_id' => $request->user()->id, 'published_at' => now()]);

            return response()->json(['id' => $versionId, 'version' => $name], 201);
        });
    }

    public function duplicate(Request $request, string $id)
    {
        $item = $this->owned($request, $id);
        $data = $request->validate(['version_id' => ['nullable', 'uuid']]);
        $query = DB::table('template_versions')->where('template_id', $id);
        $version = isset($data['version_id']) ? $query->where('id', $data['version_id'])->first() : $query->orderByDesc('published_at')->first();
        abort_unless($version, 404);

        return DB::transaction(function () use ($request, $item, $version) {
            $new = (string) Str::uuid();
            DB::table('templates')->insert(['id' => $new, 'creator_id' => $request->user()->id,
                'title' => Str::limit($item->title.' (copy)', 200, ''), 'category' => $item->category, 'scope' => 'personal',
                'created_at' => now(), 'updated_at' => now()]);
            DB::table('template_versions')->insert(['id' => (string) Str::uuid(), 'template_id' => $new, 'version' => 'v1.0',
                'change_summary' => 'Copied template', 'snapshot_json' => $version->snapshot_json, 'author_id' => $request->user()->id, 'published_at' => now()]);

            return response()->json(['id' => $new], 201);
        });
    }

    public function questions(Request $request)
    {
        $filters = $request->validate(['q' => ['nullable', 'string', 'max:200'], 'type' => ['nullable', Rule::in(QuestionSchema::TYPES)],
            'tag' => ['nullable', 'string', 'max:100'], 'include_archived' => ['sometimes', 'boolean']]);
        $query = DB::table('question_bank')->where('creator_id', $request->user()->id);
        if (! $request->boolean('include_archived')) {
            $query->whereNull('archived_at');
        }
        if (! empty($filters['q'])) {
            $query->whereLike('title', '%'.$filters['q'].'%');
        }
        if (! empty($filters['type'])) {
            $query->where('question_type', $filters['type']);
        }
        if (! empty($filters['tag'])) {
            $query->whereJsonContains('tags', $filters['tag']);
        }

        return response()->json($query->select('question_bank.*')->selectSub(DB::table('assessment_questions')->selectRaw('count(*)')
            ->whereColumn('source_question_id', 'question_bank.id'), 'usage_count')->paginate(20));
    }

    public function storeQuestion(Request $request)
    {
        $data = $request->validate(['title' => ['required', 'string', 'max:500'], 'description' => ['nullable', 'string'],
            'question_type' => ['required', Rule::in(QuestionSchema::TYPES)], 'default_options_json' => ['nullable', 'array'],
            'default_validation_json' => ['nullable', 'array'], 'tags' => ['nullable', 'array']]);
        foreach (['default_options_json', 'default_validation_json', 'tags'] as $field) {
            if (isset($data[$field])) {
                $data[$field] = json_encode($data[$field], JSON_THROW_ON_ERROR);
            }
        }
        $id = (string) Str::uuid();
        DB::table('question_bank')->insert($data + ['id' => $id, 'creator_id' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);

        return response()->json(['id' => $id], 201);
    }

    public function updateQuestion(Request $request, string $id)
    {
        $item = DB::table('question_bank')->where('id', $id)->first();
        abort_unless($item, 404);
        abort_unless($item->creator_id == $request->user()->id, 403);
        $data = $request->validate(['title' => ['sometimes', 'string', 'max:500'], 'description' => ['nullable', 'string'],
            'question_type' => ['sometimes', Rule::in(QuestionSchema::TYPES)], 'default_options_json' => ['nullable', 'array'],
            'default_validation_json' => ['nullable', 'array'], 'tags' => ['nullable', 'array'], 'archived' => ['sometimes', 'boolean']]);
        if (array_key_exists('archived', $data)) {
            $data['archived_at'] = $data['archived'] ? now() : null;
            unset($data['archived']);
        }
        foreach (['default_options_json', 'default_validation_json', 'tags'] as $field) {
            if (isset($data[$field])) {
                $data[$field] = json_encode($data[$field], JSON_THROW_ON_ERROR);
            }
        }
        DB::table('question_bank')->where('id', $id)->update($data + ['updated_at' => now()]);

        return response()->json(DB::table('question_bank')->where('id', $id)->first());
    }

    public function deleteQuestion(Request $request, string $id)
    {
        return DB::transaction(function () use ($request, $id) {
            $item = DB::table('question_bank')->where('id', $id)->lockForUpdate()->first();
            abort_unless($item, 404);
            abort_unless($item->creator_id == $request->user()->id, 403);
            abort_if(DB::table('assessment_questions')->where('source_question_id', $id)->exists(), 409);
            DB::table('question_bank')->where('id', $id)->delete();

            return response()->noContent();
        });
    }
}
