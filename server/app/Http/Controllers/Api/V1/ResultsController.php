<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\GenerateAssessmentReport;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ResultsController extends Controller
{
    private function owned(Request $request, string $id): Assessment
    {
        $item = Assessment::findOrFail($id);
        abort_unless($item->creator_id == $request->user()->id, 403);

        return $item;
    }

    public function analytics(Request $request, string $id, ResultPrivacy $privacy)
    {
        return response()->json($privacy->summary($this->owned($request, $id)));
    }

    public function responses(Request $request, string $id, ResultPrivacy $privacy)
    {
        $item = $this->owned($request, $id);
        abort_if($privacy->suppressed($item), 423, 'privacy_suppressed');
        $data = $request->validate(['per_page' => ['sometimes', 'integer', 'min:1', 'max:100'], 'section' => ['nullable', 'uuid']]);
        $questionIds = null;
        if (! empty($data['section'])) {
            abort_if($item->configuration->e2ee_enabled, 422);
            $section = $item->sections()->whereKey($data['section'])->firstOrFail();
            $questionIds = $section->questions()->pluck('id')->all();
        }
        $hidden = $privacy->withheldQuestions($item);
        // A ciphertext cannot be split, so encrypted answers wait as a whole.
        abort_if($hidden && $item->configuration->e2ee_enabled, 423, 'comments_withheld');
        $rows = DB::table('encrypted_responses')->where('assessment_id', $id)
            ->select(['id', 'is_encrypted', 'encryption_key_version', 'payload_json'])->orderBy('id')->paginate($data['per_page'] ?? 50);
        $rows->getCollection()->transform(function ($row) use ($questionIds, $hidden) {
            $payload = json_decode($row->payload_json, true);
            if ($hidden) {
                $payload = array_diff_key($payload ?? [], array_flip($hidden));
            }
            $row->payload_json = $questionIds === null ? $payload : array_intersect_key($payload ?? [], array_flip($questionIds));

            return $row;
        });

        return response()->json($rows->toArray() + ['attachments' => (object) $this->attachmentNames($item, $rows->getCollection()),
            'comments_withheld' => $hidden !== [], 'comment_min_group_size' => $item->configuration->comment_min_group_size]);
    }

    /** @return array<string, string> file names for the uploads that the answers on this page point to */
    private function attachmentNames(Assessment $assessment, Collection $rows): array
    {
        $ids = $assessment->questions()->where('question_type', 'file_attachment')->pluck('id')
            ->flatMap(fn ($question) => $rows->flatMap(fn ($row) => (array) ($row->payload_json[$question] ?? [])))->unique();

        return DB::table('response_attachments')->where('assessment_id', $assessment->id)->whereIn('id', $ids)
            ->pluck('original_filename', 'id')->all();
    }

    public function compare(Request $request, string $id, ResultPrivacy $privacy)
    {
        $item = $this->owned($request, $id);
        $data = $request->validate(['compare_ids' => ['required', 'array', 'min:1', 'max:4'], 'compare_ids.*' => ['required', 'uuid', 'distinct']]);
        $results = [];
        foreach (array_unique(array_merge([$id], $data['compare_ids'])) as $otherId) {
            $other = $this->owned($request, $otherId);
            // Without a shared template lineage, comparison would be misleading.
            $template = fn ($version) => $version ? DB::table('template_versions')->where('id', $version)->value('template_id') : null;
            abort_unless($item->template_version_id && $template($item->template_version_id) === $template($other->template_version_id), 422, 'Shared template lineage is required for comparison.');
            $results[] = ['assessment_id' => $other->id] + $privacy->summary($other);
        }

        return response()->json(['results' => $results]);
    }

    public function reports(Request $request, string $id)
    {
        $this->owned($request, $id);

        return response()->json(DB::table('reports')->where('assessment_id', $id)->orderByDesc('created_at')->limit(50)->get());
    }

    public function mine(Request $request)
    {
        return response()->json(DB::table('reports')->join('assessments', 'assessments.id', '=', 'reports.assessment_id')
            ->where('assessments.creator_id', $request->user()->id)->whereNull('assessments.deleted_at')
            ->orderByDesc('reports.created_at')->limit(50)
            ->get(['reports.id', 'reports.assessment_id', 'assessments.title as assessment_title', 'reports.format', 'reports.status', 'reports.expires_at', 'reports.created_at']));
    }

    public function export(Request $request, string $id, ResultPrivacy $privacy)
    {
        $item = $this->owned($request, $id);
        $data = $request->validate(['format' => ['required', Rule::in(['csv', 'xlsx', 'pdf', 'json_codebook'])]]);
        abort_if($item->configuration->e2ee_enabled, 422, 'Server export is unavailable for encrypted assessments.');
        abort_if($privacy->suppressed($item), 423, 'privacy_suppressed');
        $report = (string) Str::uuid();
        DB::table('reports')->insert(['id' => $report, 'assessment_id' => $id, 'requested_by' => $request->user()->id,
            'format' => $data['format'], 'status' => 'queued', 'created_at' => now(), 'updated_at' => now()]);
        GenerateAssessmentReport::dispatch($report)->onQueue('exports')->afterCommit();

        return response()->json(['report_id' => $report, 'status' => 'queued'], 202);
    }

    public function download(Request $request, string $id)
    {
        $report = DB::table('reports')->where('id', $id)->first();
        abort_unless($report, 404);
        $this->owned($request, $report->assessment_id);
        abort_if($report->expires_at && now()->gte($report->expires_at), 410);
        abort_unless($report->status === 'ready' && $report->storage_key && Storage::disk(config('voxera.disk'))->exists($report->storage_key), 409);

        return Storage::disk(config('voxera.disk'))->download($report->storage_key);
    }

    public function attachment(Request $request, string $id, string $attachment, ResultPrivacy $privacy)
    {
        $item = $this->owned($request, $id);
        abort_if($privacy->suppressed($item) || $item->configuration->e2ee_enabled || $privacy->withheldQuestions($item), 423);
        $file = DB::table('response_attachments')->where('id', $attachment)->where('assessment_id', $id)->whereNull('expires_at')->first();
        abort_unless($file && Storage::disk(config('voxera.disk'))->exists($file->storage_key), 404);
        $name = preg_replace('/[^A-Za-z0-9._ -]/', '_', $file->original_filename) ?: 'attachment';

        return Storage::disk(config('voxera.disk'))->download($file->storage_key, $name, [
            'Content-Type' => 'application/octet-stream', 'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
