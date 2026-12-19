<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Modules\Assessments\Models\Assessment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ParticipationController extends Controller
{
    private function owned(Request $request, string $id): Assessment
    {
        $item = Assessment::findOrFail($id);
        abort_unless($item->creator_id == $request->user()->id, 403);

        return $item;
    }

    public static function credentialHash(string $code): string
    {
        return hash_hmac('sha256', $code, config('app.key'));
    }

    public function memberships(Request $request, string $id)
    {
        $this->owned($request, $id);
        $query = DB::table('assessment_memberships')->where('assessment_id', $id);
        if ($request->filled('q')) {
            $query->where('participant_identifier', 'like', '%'.$request->string('q').'%');
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json($query->select(['id', 'participant_identifier', 'display_label', 'status', 'invited_at', 'submitted_bucket_at'])->orderBy('participant_identifier')->paginate(50));
    }

    public function issue(Request $request, string $id, bool $anonymous = false)
    {
        $item = $this->owned($request, $id);
        $data = $request->validate($anonymous ? ['count' => ['required', 'integer', 'min:1', 'max:1000']] : [
            'memberships' => ['required', 'array', 'min:1', 'max:5000'],
            'memberships.*.participant_identifier' => ['required', 'string', 'max:255', 'distinct'],
            'memberships.*.display_label' => ['nullable', 'string', 'max:160'],
        ]);
        abort_if($anonymous && $item->participation_mode !== 'fully_anonymous', 422);
        abort_if(! $anonymous && $item->participation_mode === 'fully_anonymous', 422);

        return DB::transaction(function () use ($id, $data, $anonymous) {
            $locked = Assessment::whereKey($id)->lockForUpdate()->firstOrFail();
            $count = $anonymous ? $data['count'] : count($data['memberships']);
            $limit = $locked->configuration->participant_capacity;
            abort_if($limit !== null && $locked->issued_credentials_count + $count > $limit, 409);
            $codes = [];
            foreach (range(0, $count - 1) as $i) {
                $membership = null;
                if (! $anonymous) {
                    $row = $data['memberships'][$i];
                    $identifier = trim($row['participant_identifier']);
                    abort_if(DB::table('assessment_memberships')->where('assessment_id', $id)->where('participant_identifier', $identifier)->exists(), 409);
                    $membership = (string) Str::uuid();
                    DB::table('assessment_memberships')->insert(['id' => $membership, 'assessment_id' => $id,
                        'participant_identifier' => $identifier, 'display_label' => $row['display_label'] ?? null,
                        'status' => 'pending', 'invited_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
                }
                $code = Str::random(48);
                $credentialId = (string) Str::uuid();
                DB::table('invitation_credentials')->insert(['id' => $credentialId, 'assessment_id' => $id, 'membership_id' => $membership,
                    'credential_hash' => self::credentialHash($code), 'status' => 'active', 'created_at' => now(), 'updated_at' => now()]);
                $codes[] = ['credential_id' => $credentialId, 'credential_code' => $code, 'membership_id' => $membership];
            }
            $locked->increment('issued_credentials_count', $count);

            return response()->json(['invitations' => $codes], 201);
        });
    }

    public function invitations(Request $request, string $id)
    {
        $this->owned($request, $id);

        return response()->json(DB::table('invitation_credentials')->where('assessment_id', $id)->select(['id', 'status', 'expires_at', 'created_at'])->paginate(50));
    }

    public function revoke(Request $request, string $id)
    {
        $this->owned($request, $id);
        $request->validate(['credential_id' => ['required', 'uuid']]);
        $updated = DB::table('invitation_credentials')->where('assessment_id', $id)->where('id', $request->input('credential_id'))
            ->where('status', 'active')->update(['status' => 'revoked', 'revoked_at' => now(), 'updated_at' => now()]);
        abort_unless($updated, 409);

        return response()->noContent();
    }

    public function verify(Request $request, string $slug)
    {
        $data = $request->validate(['credential_code' => ['required', 'string', 'max:200']]);

        return DB::transaction(function () use ($slug, $data) {
            $item = Assessment::where('slug', $slug)->lockForUpdate()->firstOrFail();
            abort_if($item->status !== 'published' || ($item->starts_at && $item->starts_at->isFuture()) || ($item->ends_at && $item->ends_at->isPast()), 409);
            $credential = DB::table('invitation_credentials')->where('assessment_id', $item->id)
                ->where('credential_hash', self::credentialHash($data['credential_code']))->lockForUpdate()->first();
            abort_unless($credential, 401);
            abort_if($credential->status === 'revoked' || ($credential->expires_at && now()->greaterThan($credential->expires_at)), 410);
            abort_if($credential->status !== 'active', 409);
            $token = Str::random(64);
            DB::table('unlinked_submission_tokens')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $item->id,
                'token_hash' => self::credentialHash($token), 'expires_at' => now()->addMinutes(30)]);
            DB::table('invitation_credentials')->where('id', $credential->id)->update(['status' => 'redeemed', 'redeemed_at' => now(), 'updated_at' => now()]);
            if ($credential->membership_id) {
                $bucket = now()->minute(intdiv(now()->minute, 15) * 15)->second(0)->microsecond(0);
                DB::table('assessment_memberships')->where('id', $credential->membership_id)->update(['status' => 'submitted', 'submitted_bucket_at' => $bucket, 'updated_at' => $bucket]);
            }

            return response()->json(['submission_token' => $token, 'expires_at' => now()->addMinutes(30)]);
        });
    }
}
