<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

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
        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(10)->by(hash('sha256', $request->ip().'|'.strtolower((string) $request->input('email')))));
        RateLimiter::for('public-read', fn (Request $request) => Limit::perMinute(120)->by(hash_hmac('sha256', (string) $request->ip(), (string) config('app.key'))));
        RateLimiter::for('public-submit', fn (Request $request) => Limit::perMinute(20)->by(hash_hmac('sha256', (string) $request->ip(), (string) config('app.key'))));
        RateLimiter::for('creator-api', fn (Request $request) => Limit::perMinute(180)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('exports', fn (Request $request) => Limit::perHour(10)->by($request->user()?->id ?: $request->ip()));
    }
}
