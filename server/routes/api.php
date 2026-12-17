<?php

use App\Http\Controllers\Api\V1\HealthController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::prefix('v1')->group(function (): void {
    Route::get('/health', HealthController::class);

    // Phase 1+ API route groups (see docs/plan/backend/PLAN-B-00.md):
    // Route::prefix('auth')->group(...);
    // Route::prefix('assessments')->middleware('auth:sanctum')->group(...);
    // Route::prefix('questions')->middleware('auth:sanctum')->group(...);
    // Route::prefix('templates')->middleware('auth:sanctum')->group(...);
    // Route::prefix('public/assessments')->group(...);
    // Route::prefix('events')->middleware('auth:sanctum')->group(...);
});
