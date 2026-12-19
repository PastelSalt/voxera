<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\BroadcastLiveSnapshot;
use App\Jobs\DeliverSubmissionReceipt;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\AnswerValidator;
use App\Modules\Assessments\Services\WeightedScoring;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PublicAssessmentController extends Controller
{
    public function show(string $slug, bool $live = false)
    {
        $item = Assessment::where('slug', $slug)->with(['configuration', 'sections.questions'])->firstOrFail();
        $config = $item->configuration;
        abort_if($item->execution_mode === 'live' && ! $live, 404);
        $status = $item->status;
        if ($status === 'scheduled' && $item->starts_at && ! $item->starts_at->isFuture()) {
            $status = 'published';
        }
        if ($item->starts_at?->isFuture() && in_array($status, ['scheduled', 'published'])) {
            $status = 'scheduled';
        }
        if ($item->ends_at?->isPast() && in_array($status, ['scheduled', 'published'])) {
            $status = 'closed';
        }
        if ($status === 'published' && $config->response_capacity !== null && $item->accepted_responses_count >= $config->response_capacity) {
            $status = 'full';
        }
        abort_if($status === 'draft' || $status === 'archived', 404);
        $sections = $item->sections->map(fn ($section) => ['id' => $section->id, 'title' => $section->title,
            'description' => $section->description, 'questions' => $section->questions->map(function ($q) {
                $config = $q->config_json ?? [];
                unset($config['scores']);

                return ['id' => $q->id, 'title' => $q->title, 'question_type' => $q->question_type,
                    'required' => $q->required, 'config_json' => $config, 'visibility_rule' => $q->visibility_rule];
            })]);

        return response()->json(['slug' => $item->slug, 'title' => $item->title, 'description' => $item->description,
            'status' => $status === 'published' ? 'open' : $status, 'participation_mode' => $item->participation_mode, 'starts_at' => $item->starts_at, 'ends_at' => $item->ends_at,
            'consent_notice' => $config->consent_notice, 'e2ee_enabled' => $config->e2ee_enabled,
            'encryption_public_key' => $config->encryption_public_key, 'key_version' => $config->encryption_key_version,
            'requires_credential' => $item->participation_mode !== 'fully_anonymous' || $item->issued_credentials_count > 0,
            'sections' => $sections]);
    }

    public function submit(Request $request, string $slug, ?string $liveSessionId = null)
    {
        $key = $request->header('Idempotency-Key');
        abort_unless(is_string($key) && Str::isUuid($key), 400);
        $payload = $request->json()->all();
        $payloadHash = hash('sha256', json_encode($payload, JSON_THROW_ON_ERROR));

        return DB::transaction(function () use ($request, $slug, $key, $payload, $payloadHash, $liveSessionId) {
            $item = Assessment::where('slug', $slug)->lockForUpdate()->firstOrFail();
            abort_if($item->execution_mode === 'live' && ! $liveSessionId, 409);
            $prior = DB::table('idempotency_keys')->where('assessment_id', $item->id)->where('key_hash', hash('sha256', $key))->first();
            if ($prior) {
                abort_unless(hash_equals($prior->payload_hash, $payloadHash), 409);

                return response()->json(['reference_code' => $prior->reference_code, 'replayed' => true]);
            }
            $config = $item->configuration;
            if ($item->status === 'scheduled' && $item->starts_at && ! $item->starts_at->isFuture() && ! $item->ends_at?->isPast()) {
                $item->update(['status' => 'published']);
            }
            abort_if($item->status !== 'published' || $item->starts_at?->isFuture() || $item->ends_at?->isPast(), 409);
            abort_if($config->response_capacity !== null && $item->accepted_responses_count >= $config->response_capacity, 409);
            $requiresToken = $item->participation_mode !== 'fully_anonymous' || $item->issued_credentials_count > 0;
            if ($requiresToken) {
                $token = $request->attributes->get('submission_token');
                abort_unless($token, 401);
                $consumed = DB::table('unlinked_submission_tokens')->where('assessment_id', $item->id)
                    ->where('token_hash', ParticipationController::credentialHash($token))->whereNull('consumed_at')
                    ->where('expires_at', '>', now())->update(['consumed_at' => now()]);
                abort_unless($consumed, 409);
            }
            if ($config->e2ee_enabled) {
                $envelope = $payload['encrypted_payload'] ?? null;
                abort_unless(array_keys($payload) === ['encrypted_payload'] && is_array($envelope) &&
                    ! array_diff(array_keys($envelope), ['ciphertext', 'iv', 'auth_tag', 'ephemeral_public_key', 'key_version']) &&
                    ($envelope['key_version'] ?? null) === $config->encryption_key_version &&
                    is_string($envelope['ciphertext'] ?? null) && strlen($envelope['ciphertext']) <= 2097152 &&
                    $this->validBytes($envelope['ciphertext'] ?? null, 1) &&
                    $this->validBytes($envelope['iv'] ?? null, 12, 12) &&
                    $this->validBytes($envelope['auth_tag'] ?? null, 16, 16) &&
                    $this->validBytes($envelope['ephemeral_public_key'] ?? null, 32, 32), 422);
                $stored = $envelope;
            } else {
                $request->validate(['answers' => ['required', 'array']]);
                $stored = app(AnswerValidator::class)->validate($item, $payload['answers']);
            }
            $now = now();
            $score = ! $config->e2ee_enabled && $config->scoring_enabled
                ? app(WeightedScoring::class)->score($item->load('questions')->loadMissing('configuration'), $stored)['overall'] : null;
            $bucket = $item->participation_mode === 'identified' ? $now : $now->copy()->minute(intdiv($now->minute, 15) * 15)->second(0)->microsecond(0);
            DB::table('encrypted_responses')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $item->id,
                'respondent_user_id' => null, 'is_encrypted' => $config->e2ee_enabled,
                'encryption_key_version' => $config->e2ee_enabled ? $config->encryption_key_version : null,
                'payload_json' => json_encode($stored, JSON_THROW_ON_ERROR), 'score_total' => $score, 'submitted_at' => $bucket]);
            $reference = strtoupper(Str::random(24));
            DB::table('submission_receipts')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $item->id,
                'reference_code' => $reference, 'submitted_at' => $bucket, 'receipt_requested' => false]);
            DB::table('idempotency_keys')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $item->id,
                'key_hash' => hash('sha256', $key), 'payload_hash' => $payloadHash, 'reference_code' => $reference,
                'created_at' => $now, 'expires_at' => $now->copy()->addHours(72)]);
            $count = $item->accepted_responses_count + 1;
            $item->update(['accepted_responses_count' => $count, 'version' => $item->version + 1,
                'status' => $config->response_capacity !== null && $count >= $config->response_capacity ? 'closed' : 'published',
                'closed_at' => $config->response_capacity !== null && $count >= $config->response_capacity ? $now : null]);
            if ($liveSessionId) {
                if ($item->status === 'closed') {
                    DB::table('live_sessions')->where('id', $liveSessionId)->update([
                        'status' => 'closed', 'timer_ends_at' => null, 'updated_at' => $now]);
                }
                BroadcastLiveSnapshot::schedule($liveSessionId);
            }

            return response()->json(['reference_code' => $reference, 'submitted_at' => $bucket], 201);
        });
    }

    private function validBytes(mixed $value, int $min, ?int $max = null): bool
    {
        if (! is_string($value)) {
            return false;
        }
        $decoded = base64_decode($value, true);

        return $decoded !== false && strlen($decoded) >= $min && ($max === null || strlen($decoded) <= $max);
    }

    public function receipt(Request $request, string $slug)
    {
        $data = $request->validate(['reference_code' => ['required', 'string', 'max:32'], 'email' => ['required', 'email', 'max:255']]);
        $item = Assessment::where('slug', $slug)->firstOrFail();
        abort_unless($item->configuration->allow_email_receipt, 403);
        DB::transaction(function () use ($item, $data) {
            $receipt = DB::table('submission_receipts')->where('assessment_id', $item->id)->where('reference_code', $data['reference_code'])->lockForUpdate()->first();
            abort_unless($receipt, 404);
            abort_if($receipt->receipt_requested, 409);
            DB::table('submission_receipts')->where('id', $receipt->id)->update(['receipt_requested' => true]);
            $recordId = (string) Str::uuid();
            DB::table('receipt_delivery_records')->insert(['id' => $recordId, 'assessment_id' => $item->id,
                'reference_code' => $data['reference_code'], 'recipient_email_encrypted' => Crypt::encryptString($data['email']),
                'status' => 'queued', 'purge_after' => now()->addDay(), 'created_at' => now()]);
            DeliverSubmissionReceipt::dispatch($recordId)->afterCommit();
        });

        return response()->json(['status' => 'queued'], 202);
    }
}
