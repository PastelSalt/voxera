<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ScrubAnonymousRequestMetadata
{
    public function handle(Request $request, Closure $next): Response
    {
        $request->attributes->set('submission_token', $request->bearerToken());
        foreach (['User-Agent', 'X-Forwarded-For', 'X-Real-IP', 'Referer', 'Cookie', 'Authorization'] as $header) {
            $request->headers->remove($header);
        }
        foreach (['REMOTE_ADDR', 'HTTP_USER_AGENT', 'HTTP_X_FORWARDED_FOR', 'HTTP_X_REAL_IP', 'HTTP_REFERER', 'HTTP_COOKIE', 'HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION'] as $key) {
            $request->server->remove($key);
        }

        return $next($request);
    }
}
