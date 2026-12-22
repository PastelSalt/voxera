<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\BroadcastLiveSnapshot;
use App\Jobs\DeliverSubmissionReceipt;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\AnswerValidator;
use App\Modules\Assessments\Services\CoarseClock;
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
            'about' => ['controller_name' => $config->controller_name, 'controller_contact' => $config->controller_contact,
                'retention_days' => $config->retention_days, 'min_group_size' => $config->min_group_size],
            'encryption_public_key' => $config->encryption_public_key, 'key_version' => $config->encryption_key_version,
            'requires_credential' => $item->requiresCredential(),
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
            // Automatic timestamps would record the exact moment this person answered.
            $item->timestamps = false;
            $bucket = CoarseClock::quarterHour();
            abort_if($item->execution_mode === 'live' && ! $liveSessionId, 409);
            $prior = DB::table('idempotency_keys')->where('assessment_id', $item->id)->where('key_hash', hash('sha256', $key))->first();
            if ($prior) {
                abort_unless(hash_equals($prior->payload_hash, $payloadHash), 409);

                return response()->json(['reference_code' => $prior->reference_code, 'replayed' => true,
                    'receipt_available' => (bool) $item->configuration->allow_email_receipt]);
            }
            $config = $item->configuration;
            if ($item->status === 'scheduled' && $item->starts_at && ! $item->starts_at->isFuture() && ! $item->ends_at?->isPast()) {
                $item->forceFill(['status' => 'published', 'updated_at' => $bucket])->save();
            }
            abort_if($item->status !== 'published' || $item->starts_at?->isFuture() || $item->ends_at?->isPast(), 409);
            abort_if($config->response_capacity !== null && $item->accepted_responses_count >= $config->response_capacity, 409);
            if ($item->requiresCredential()) {
                $token = $request->attributes->get('submission_token');
                abort_unless($token, 401);
                $this->redeem($item->id, $token);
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
            $score = ! $config->e2ee_enabled && $config->scoring_enabled
                ? app(WeightedScoring::class)->score($item->load('questions')->loadMissing('configuration'), $stored)['overall'] : null;
            // Answers are dated to the day only, so their time cannot be matched with a roster change.
            $day = $bucket->copy()->startOfDay();
            DB::table('encrypted_responses')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $item->id,
                'respondent_user_id' => null, 'is_encrypted' => $config->e2ee_enabled,
                'encryption_key_version' => $config->e2ee_enabled ? $config->encryption_key_version : null,
                'payload_json' => json_encode($stored, JSON_THROW_ON_ERROR), 'score_total' => $score, 'submitted_at' => $day]);
            $reference = strtoupper(Str::random(24));
            DB::table('submission_receipts')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $item->id,
                'reference_code' => $reference, 'submitted_at' => $day, 'receipt_requested' => false]);
            DB::table('idempotency_keys')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $item->id,
                'key_hash' => hash('sha256', $key), 'payload_hash' => $payloadHash, 'reference_code' => $reference,
                'created_at' => $bucket, 'expires_at' => $bucket->copy()->addHours(72)]);
            $count = $item->accepted_responses_count + 1;
            $item->forceFill(['accepted_responses_count' => $count, 'version' => $item->version + 1, 'updated_at' => $bucket,
                'status' => $config->response_capacity !== null && $count >= $config->response_capacity ? 'closed' : 'published',
                'closed_at' => $config->response_capacity !== null && $count >= $config->response_capacity ? $bucket : null])->save();
            if ($liveSessionId) {
                if ($item->status === 'closed') {
                    DB::table('live_sessions')->where('id', $liveSessionId)->update([
                        'status' => 'closed', 'timer_ends_at' => null, 'updated_at' => $bucket]);
                }
                BroadcastLiveSnapshot::schedule($liveSessionId);
            }

            return response()->json(['reference_code' => $reference, 'submitted_at' => $day,
                'receipt_available' => (bool) $config->allow_email_receipt], 201);
        });
    }

    /** Uses up the token and the code behind it, and drops the only link between them. No time is recorded. */
    private function redeem(string $assessment, string $token): void
    {
        $row = DB::table('unlinked_submission_tokens')->where('assessment_id', $assessment)
            ->where('token_hash', ParticipationController::credentialHash($token))->where('expires_at', '>', now())->lockForUpdate()->first();
        abort_unless($row, 409);
        DB::table('unlinked_submission_tokens')->where('id', $row->id)->delete();
        $credential = DB::table('invitation_credentials')->where('id', $row->invitation_credential_id)->lockForUpdate()->first();
        abort_unless($credential && $credential->status === 'active', 409);
        DB::table('invitation_credentials')->where('id', $credential->id)->update(['status' => 'redeemed']);
        if ($credential->membership_id) {
            DB::table('assessment_memberships')->where('id', $credential->membership_id)->update(['status' => 'submitted']);
        }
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
                'status' => 'queued', 'purge_after' => CoarseClock::quarterHour()->addDay(), 'created_at' => CoarseClock::quarterHour()]);
            DeliverSubmissionReceipt::dispatch($recordId)->afterCommit();
        });

        return response()->json(['status' => 'queued'], 202);
    }
}
