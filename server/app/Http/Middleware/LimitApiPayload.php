<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class LimitApiPayload
{
    public function handle(Request $request, Closure $next)
    {
        $limit = $request->is('api/v1/assessments/*/sections', 'api/v1/templates*') ? 2097152 : 1048576;
        if ($request->is('api/v1/public/assessments/*/attachments')) {
            // Room for the multipart wrapping around the largest file.
            $limit = config('voxera.attachment_max_bytes') + 524288;
        }
        $length = (int) $request->server('CONTENT_LENGTH', 0);
        abort_if($length > $limit, 413);
        if ($request->isJson()) {
            abort_if(strlen($request->getContent()) > $limit, 413);
        }

        return $next($request);
    }
}
