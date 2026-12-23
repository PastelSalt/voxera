<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\SendAccountMail;
use App\Models\User;
use App\Modules\Assessments\Services\Audit;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;

class AuthController extends Controller
{
    private function userData(User $user): array
    {
        return ['id' => $user->id, 'name' => $user->name, 'email' => $user->email,
            'email_verified_at' => $user->email_verified_at, 'needs_email_verification' => $user->needsEmailVerification(),
            'roles' => [$user->role],
            'has_public_key' => DB::table('user_encryption_keys')->where('user_id', $user->id)->where('is_active', true)->exists()];
    }

    private function issueToken(User $user, string $device = 'browser', bool $remember = false): string
    {
        return $user->createToken(Str::limit($device, 100, ''), ['*'], now()->addDays($remember ? 30 : 7))->plainTextToken;
    }

    public function sendVerification(User $user): void
    {
        $token = Str::random(64);
        DB::table('email_verification_tokens')->updateOrInsert(['user_id' => $user->id], [
            'token_hash' => hash('sha256', $token), 'expires_at' => now()->addHour(),
        ]);
        $url = rtrim(config('app.frontend_url'), '/').'/verify-email/'.$token;
        SendAccountMail::dispatch($user->email, 'Verify your Voxera email', 'Verify your Voxera email address: '.$url)->afterCommit();
    }

    public function register(Request $request)
    {
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $data = $request->validate(['name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:255'],
            'password' => ['required', 'confirmed', PasswordRule::min(10)->mixedCase()->numbers()->symbols()]]);
        // The answer is the same either way, so this form cannot be used to find out who has an account.
        if (User::where('email', $data['email'])->exists()) {
            // Same hashing work as the other branch.
            Hash::make($data['password']);
            $this->sendAlreadyRegistered($data['email']);
        } else {
            try {
                $user = User::create($data)->refresh();
                if ($user->needsEmailVerification()) {
                    $this->sendVerification($user);
                }
            } catch (UniqueConstraintViolationException) {
                $this->sendAlreadyRegistered($data['email']);
            }
        }

        $verify = (bool) config('voxera.require_email_verification');

        return response()->json(['message' => $verify ? 'Check your email to continue.' : 'Sign in to continue.',
            'verification_required' => $verify], 202);
    }

    private function sendAlreadyRegistered(string $email): void
    {
        SendAccountMail::dispatch($email, 'Your Voxera account', 'Someone tried to register with this address, which already has a Voxera account. '
            .'Sign in, or reset your password: '.rtrim(config('app.frontend_url'), '/').'/forgot-password');
    }

    /** Checked for unknown emails, so they take as long as known ones. */
    public static function dummyHash(): string
    {
        return Cache::rememberForever('auth.dummy-hash.'.config('hashing.bcrypt.rounds'), fn () => Hash::make(Str::random(32)));
    }

    public function login(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'], 'device_name' => ['sometimes', 'string', 'max:100']]);
        $user = User::where('email', Str::lower(trim($data['email'])))->first();
        if (! Hash::check($data['password'], $user?->password ?? self::dummyHash()) || ! $user) {
            $subject = $user ? (string) $user->id : 'unknown:'.substr(hash_hmac('sha256', Str::lower(trim($data['email'])), (string) config('app.key')), 0, 16);
            Audit::record($user?->id, 'user.login_failed', $subject);

            return response()->json(['code' => 'invalid_credentials', 'message' => 'Email or password is incorrect.'], 401);
        }
        if ($user->status !== 'active') {
            return response()->json(['code' => 'account_locked', 'message' => 'Account is unavailable.'], 423);
        }

        Audit::record($user->id, 'user.login', (string) $user->id);

        return response()->json(['user' => $this->userData($user), 'token' => $this->issueToken($user, $data['device_name'] ?? 'browser', $data['remember'] ?? false)]);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $this->userData($request->user())]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();
        Audit::record($request->user()->id, 'user.logout', (string) $request->user()->id);

        return response()->noContent();
    }

    public function resend(Request $request)
    {
        if ($request->user()->email_verified_at) {
            return response()->json(['code' => 'already_verified', 'message' => 'Email already verified.'], 409);
        }
        $this->sendVerification($request->user());

        return response()->json(['message' => 'Verification link sent.'], 202);
    }

    public function verify(string $token)
    {
        $verified = DB::transaction(function () use ($token) {
            $row = DB::table('email_verification_tokens')->where('token_hash', hash('sha256', $token))->lockForUpdate()->first();
            if (! $row || now()->greaterThan($row->expires_at)) {
                return false;
            }
            User::whereKey($row->user_id)->update(['email_verified_at' => now()]);
            DB::table('email_verification_tokens')->where('user_id', $row->user_id)->delete();

            return true;
        });

        return $verified ? response()->json(['message' => 'Email verified.']) : response()->json(['code' => 'gone', 'message' => 'Verification link is invalid or expired.'], 410);
    }

    public function forgot(Request $request)
    {
        $request->validate(['email' => ['required', 'email']]);
        Password::sendResetLink(['email' => Str::lower(trim($request->input('email')))]);

        return response()->json(['message' => 'If an account exists, reset instructions have been sent.'], 202);
    }

    public function reset(Request $request)
    {
        $data = $request->validate(['token' => ['required', 'string'], 'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::min(10)->mixedCase()->numbers()->symbols()]]);
        $data['email'] = Str::lower(trim($data['email']));
        $status = Password::reset($data, function (User $user, string $password) {
            $user->forceFill(['password' => Hash::make($password), 'remember_token' => Str::random(60)])->save();
            $user->tokens()->delete();
        });

        return $status === Password::PASSWORD_RESET ? response()->json(['message' => 'Password updated.'])
            : response()->json(['code' => 'gone', 'message' => 'Reset link is invalid or expired.'], 410);
    }
}
