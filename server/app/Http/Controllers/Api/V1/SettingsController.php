<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Modules\Assessments\Services\AccountExport;
use App\Modules\Assessments\Services\Audit;
use App\Modules\Assessments\Services\CreatorShutdown;
use App\Modules\Assessments\Services\OrganizationSafety;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class SettingsController extends Controller
{
    public function profile(Request $request, AuthController $auth)
    {
        $user = $request->user();
        // Compare and store one spelling, so the unique rule sees what will be saved.
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $data = $request->validate(['name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'current_password' => ['nullable', 'string']]);
        $email = $data['email'];
        $emailChanged = $email !== $user->email;
        if ($emailChanged && ! Hash::check($data['current_password'] ?? '', $user->password)) {
            abort(403);
        }
        $changes = ['name' => $data['name'], 'email' => $email];
        if ($email !== $user->email) {
            $changes['email_verified_at'] = null;
        }
        $user->forceFill($changes)->save();
        if ($emailChanged) {
            $user->tokens()->delete();
            if ($user->needsEmailVerification()) {
                $auth->sendVerification($user);
            }
            Audit::record($user->id, 'user.email_changed', (string) $user->id);
        }

        $user = $user->fresh();

        return response()->json(['user' => $user->only(['id', 'name', 'email', 'email_verified_at'])
            + ['needs_email_verification' => $user->needsEmailVerification()]]);
    }

    public function deleteProfile(Request $request)
    {
        $request->validate(['current_password' => ['required', 'string']]);
        $user = $request->user();
        abort_unless(Hash::check($request->input('current_password'), $user->password), 403);
        DB::transaction(function () use ($user) {
            app(OrganizationSafety::class)->ensureCanDeactivate($user->id);
            app(CreatorShutdown::class)->close($user->id, delete: true);
            $user->tokens()->delete();
            DB::table('organization_members')->where('user_id', $user->id)->delete();
            DB::table('user_encryption_keys')->where('user_id', $user->id)->delete();
            DB::table('email_verification_tokens')->where('user_id', $user->id)->delete();
            $user->forceFill(['name' => 'Deleted account', 'email' => 'deleted-'.Str::uuid().'@invalid.example',
                'password' => Str::random(64), 'email_verified_at' => null, 'status' => 'suspended'])->save();
            $user->delete();
        });

        return response()->noContent();
    }

    public function export(Request $request, AccountExport $export)
    {
        Audit::record($request->user()->id, 'user.data_exported', (string) $request->user()->id);

        return response()->json($export->for($request->user()), 200, [
            'Content-Disposition' => 'attachment; filename="voxera-account-'.now()->toDateString().'.json"',
            'Cache-Control' => 'no-store',
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    public function sessions(Request $request)
    {
        return response()->json(['sessions' => $request->user()->tokens()->get(['id', 'name', 'last_used_at', 'expires_at', 'created_at'])]);
    }

    public function revokeSessions(Request $request)
    {
        $request->validate(['token_id' => ['nullable', 'integer'], 'others_only' => ['nullable', 'boolean']]);
        $query = $request->user()->tokens();
        if ($request->boolean('others_only')) {
            $query->where('id', '!=', $request->user()->currentAccessToken()->id);
        } elseif ($request->filled('token_id')) {
            $query->where('id', $request->integer('token_id'));
        } else {
            abort(400);
        }
        $query->delete();

        return response()->noContent();
    }

    public function keys(Request $request)
    {
        return response()->json(['keys' => DB::table('user_encryption_keys')->where('user_id', $request->user()->id)->orderByDesc('key_version')->get()]);
    }

    public function rotateKey(Request $request)
    {
        abort_if($request->user()->needsEmailVerification(), 403);
        // A stolen session must not be able to redirect future answers to another key.
        abort_unless(Hash::check((string) $request->input('current_password'), $request->user()->password), 403);
        $data = $request->validate(['public_key_b64' => ['required', 'string', 'max:256'],
            'fingerprint' => ['required', 'regex:/^[a-f0-9]{64}$/'],
            'encrypted_private_key_blob' => ['nullable', 'array']]);
        $public = base64_decode($data['public_key_b64'], true);
        abort_unless($public !== false && strlen($public) === 32 && hash_equals(hash('sha256', $public), $data['fingerprint']), 422);
        $key = DB::transaction(function () use ($request, $data) {
            $user = $request->user()->newQuery()->whereKey($request->user()->id)->lockForUpdate()->firstOrFail();
            $keys = DB::table('user_encryption_keys')->where('user_id', $user->id);
            $version = ((clone $keys)->max('key_version') ?? 0) + 1;
            $keys->where('is_active', true)->update(['is_active' => false, 'updated_at' => now()]);
            $key = ['id' => (string) Str::uuid(), 'user_id' => $user->id, 'key_version' => $version,
                'algorithm' => 'X25519', 'public_key_b64' => $data['public_key_b64'], 'fingerprint' => $data['fingerprint'],
                'encrypted_private_key_blob' => isset($data['encrypted_private_key_blob']) ? json_encode($data['encrypted_private_key_blob']) : null,
                'is_active' => true, 'created_at' => now(), 'updated_at' => now()];
            DB::table('user_encryption_keys')->insert($key);
            Audit::record($request->user()->id, 'key.rotate', $key['id']);

            return $key;
        });

        return response()->json(['key' => $key], 201);
    }
}
