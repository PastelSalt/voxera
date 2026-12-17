<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class HealthController extends Controller
{
    /**
     * Return basic service and active database driver health metadata.
     */
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'service' => 'voxera-api',
            'version' => '0.1.0',
            'database' => config('database.default'),
            'timestamp' => now()->utc()->toIso8601String(),
        ]);
    }
}
