<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Broadcast::channel('live-session.{id}', function ($user, string $id) {
            return DB::table('live_sessions')->join('assessments', 'assessments.id', '=', 'live_sessions.assessment_id')
                ->where('live_sessions.id', $id)->where('assessments.creator_id', $user->id)
                ->whereNull('assessments.deleted_at')->exists();
        });
        ResetPassword::createUrlUsing(fn ($user, string $token) => rtrim(config('app.frontend_url'), '/').'/reset-password/'.$token.'?email='.urlencode($user->email));
        $this->configureRateLimits();
        if ($proxies = config('voxera.trusted_proxies')) {
            TrustProxies::at($proxies);
        }
        RateLimiter::for('creator-api', fn (Request $request) => Limit::perMinute(180)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('exports', fn (Request $request) => Limit::perHour(10)->by($request->user()?->id ?: $request->ip()));
    }

    /** Keys are HMACs, so the limiter's store never holds an address or an email. */
    private function configureRateLimits(): void
    {
        $key = fn (string $value) => hash_hmac('sha256', $value, (string) config('app.key'));

        RateLimiter::for('auth', function (Request $request) use ($key) {
            $limits = [Limit::perMinute(30)->by('ip:'.$key((string) $request->ip()))];
            $email = Str::lower(trim((string) $request->input('email')));
            if ($email !== '') {
                $limits[] = Limit::perMinute(10)->by('pair:'.$key($request->ip().'|'.$email));
                // Higher than the pair limit, so one address cannot easily lock someone else out.
                $limits[] = Limit::perMinute(20)->by('account:'.$key($email));
            }

            return $limits;
        });
        // A class or an audience often shares one address, so limits are counted per activity first.
        RateLimiter::for('public-read', fn (Request $request) => [
            Limit::perMinute(600)->by('one:'.$key($request->ip().'|'.($request->route('slug') ?? $request->route('code')))),
            Limit::perMinute(1200)->by('all:'.$key((string) $request->ip())),
        ]);
        RateLimiter::for('public-submit', fn (Request $request) => [
            Limit::perMinute(300)->by('one:'.$key($request->ip().'|'.$request->path())),
            Limit::perMinute(1200)->by('all:'.$key((string) $request->ip())),
        ]);
    }
}
