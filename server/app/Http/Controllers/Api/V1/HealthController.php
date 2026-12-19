<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    /**
     * Return basic service and active database driver health metadata.
     */
    public function __invoke(Request $request): JsonResponse
    {
        if ($request->boolean('deep')) {
            try {
                DB::select('SELECT 1');
            } catch (\Throwable) {
                return response()->json(['code' => 'service_unavailable', 'message' => 'Database unavailable.',
                    'errors' => (object) [], 'request_id' => $request->attributes->get('request_id'), 'retry_after' => null], 503);
            }
        }

        return response()->json([
            'status' => 'ok',
            'service' => 'voxera-api',
            'version' => '0.1.0',
            'database' => config('database.default'),
            'timestamp' => now()->utc()->toIso8601String(),
        ]);
    }
}
