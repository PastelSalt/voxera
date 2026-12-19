<?php

use App\Http\Middleware\AssignRequestId;
use App\Http\Middleware\EnsureActiveAccount;
use App\Http\Middleware\LimitApiPayload;
use App\Http\Middleware\RequirePlatformAdmin;
use App\Http\Middleware\ScrubAnonymousRequestMetadata;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(prepend: [AssignRequestId::class, LimitApiPayload::class]);
        $middleware->alias(['anonymous.privacy' => ScrubAnonymousRequestMetadata::class, 'account.active' => EnsureActiveAccount::class,
            'platform.admin' => RequirePlatformAdmin::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->report(function (Throwable $error) {
            if (request()->is('api/v1/public/*')) {
                Log::warning('Public API request failed', [
                    'request_id' => request()->attributes->get('request_id'),
                    'exception' => $error::class,
                ]);

                return false;
            }
        });
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        $exceptions->render(function (Throwable $error, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }
            $status = match (true) {
                $error instanceof ValidationException => 422,
                $error instanceof AuthenticationException => 401,
                $error instanceof HttpExceptionInterface => $error->getStatusCode(),
                default => 500,
            };
            $code = match ($status) {
                400 => 'bad_request', 401 => 'unauthenticated', 403 => 'forbidden', 404 => 'not_found',
                409 => 'conflict', 410 => 'gone', 419 => 'csrf_mismatch', 422 => 'validation_error',
                413 => 'payload_too_large', 415 => 'unsupported_media_type', 423 => 'privacy_suppressed', 429 => 'rate_limited', 503 => 'service_unavailable', default => 'server_error',
            };
            $headers = $error instanceof HttpExceptionInterface ? $error->getHeaders() : [];
            $message = match ($status) {
                401 => 'Authentication required.', 403 => 'Access denied.', 404 => 'Resource not found.',
                422 => 'Please correct the highlighted fields.', 429 => 'Too many requests.',
                503 => 'Service temporarily unavailable.', default => $status >= 500 ? 'An unexpected error occurred.' : 'The request could not be completed.',
            };
            $id = $request->attributes->get('request_id', (string) Str::uuid());

            return response()->json(['code' => $code, 'message' => $message,
                'errors' => $error instanceof ValidationException ? $error->errors() : (object) [],
                'request_id' => $id, 'retry_after' => isset($headers['Retry-After']) ? (int) $headers['Retry-After'] : null,
            ], $status, $headers + ['X-Request-Id' => $id]);
        });
    })->create();
