<?php

use App\Http\Controllers\Api\V1\AssessmentController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\GovernanceController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\LiveController;
use App\Http\Controllers\Api\V1\ParticipationController;
use App\Http\Controllers\Api\V1\PublicAssessmentController;
use App\Http\Controllers\Api\V1\PublicAttachmentController;
use App\Http\Controllers\Api\V1\ResultsController;
use App\Http\Controllers\Api\V1\SettingsController;
use App\Http\Controllers\Api\V1\TemplateController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Route;

// PostgreSQL raises an error, not "no rows", when a uuid column is compared with other text.
$uuid = '[\da-fA-F]{8}-[\da-fA-F]{4}-[\da-fA-F]{4}-[\da-fA-F]{4}-[\da-fA-F]{12}';
Route::pattern('id', $uuid);
Route::pattern('attachment', $uuid);
Route::pattern('member', $uuid);

Route::get('/health', HealthController::class);
Route::post('/broadcasting/auth', fn (Request $request) => Broadcast::auth($request))
    ->middleware(['auth:sanctum', 'account.active']);

Route::prefix('v1')->group(function (): void {
    Route::get('/health', HealthController::class);
    // What the client needs to know to tell people the truth about this server.
    Route::get('/features', fn () => response()->json([
        'email_verification' => (bool) config('voxera.require_email_verification'),
        // The log and array mailers keep the message instead of delivering it.
        'sends_email' => ! in_array(config('mail.default'), ['log', 'array'], true),
    ]))->middleware('throttle:public-read');

    Route::prefix('auth')->group(function () {
        Route::middleware('throttle:auth')->group(function () {
            Route::post('register', [AuthController::class, 'register']);
            Route::post('login', [AuthController::class, 'login']);
            Route::post('email/verify/{token}', [AuthController::class, 'verify']);
            Route::post('password/forgot', [AuthController::class, 'forgot']);
            Route::post('password/reset', [AuthController::class, 'reset']);
        });
        Route::middleware(['auth:sanctum', 'account.active'])->group(function () {
            Route::get('me', [AuthController::class, 'me']);
            Route::post('logout', [AuthController::class, 'logout']);
            Route::post('email/resend', [AuthController::class, 'resend'])->middleware('throttle:auth');
        });
    });
    Route::prefix('settings')->middleware(['auth:sanctum', 'account.active', 'throttle:creator-api'])->group(function () {
        Route::patch('profile', [SettingsController::class, 'profile']);
        Route::delete('profile', [SettingsController::class, 'deleteProfile']);
        Route::get('export', [SettingsController::class, 'export'])->middleware('throttle:exports');
        Route::get('sessions', [SettingsController::class, 'sessions']);
        Route::delete('sessions', [SettingsController::class, 'revokeSessions']);
        Route::get('keys', [SettingsController::class, 'keys']);
        Route::post('keys', [SettingsController::class, 'rotateKey']);
    });
    Route::prefix('assessments')->middleware(['auth:sanctum', 'account.active', 'throttle:creator-api'])->group(function () {
        Route::get('/', [AssessmentController::class, 'index']);
        Route::post('/', [AssessmentController::class, 'store']);
        Route::get('{id}', [AssessmentController::class, 'show']);
        Route::patch('{id}', [AssessmentController::class, 'update']);
        Route::delete('{id}', [AssessmentController::class, 'destroy']);
        Route::post('{id}/sections', [AssessmentController::class, 'sections']);
        Route::put('{id}/sections', [AssessmentController::class, 'sections']);
        Route::post('{id}/publish', [AssessmentController::class, 'publish']);
        Route::post('{id}/close', [AssessmentController::class, 'close']);
        Route::post('{id}/duplicate', [AssessmentController::class, 'duplicate']);
        Route::get('{id}/memberships', [ParticipationController::class, 'memberships']);
        Route::post('{id}/memberships', [ParticipationController::class, 'issue']);
        Route::post('{id}/memberships/{member}/reissue', [ParticipationController::class, 'reissue']);
        Route::get('{id}/invitations', [ParticipationController::class, 'invitations']);
        Route::post('{id}/invitations', fn (Request $request, string $id, ParticipationController $controller) => $controller->issue($request, $id, true));
        Route::delete('{id}/invitations', [ParticipationController::class, 'revoke']);
        Route::get('{id}/analytics', [ResultsController::class, 'analytics']);
        Route::get('{id}/responses', [ResultsController::class, 'responses']);
        Route::get('{id}/compare', [ResultsController::class, 'compare']);
        Route::get('{id}/reports', [ResultsController::class, 'reports']);
        Route::get('{id}/attachments/{attachment}', [ResultsController::class, 'attachment']);
        Route::post('{id}/exports', [ResultsController::class, 'export'])->middleware('throttle:exports');
    });
    Route::middleware(['auth:sanctum', 'account.active', 'throttle:creator-api'])->group(function () {
        Route::prefix('templates')->group(function () {
            Route::get('/', [TemplateController::class, 'index']);
            Route::post('/', [TemplateController::class, 'store']);
            Route::get('{id}', [TemplateController::class, 'show']);
            Route::patch('{id}', [TemplateController::class, 'update']);
            Route::post('{id}/versions', [TemplateController::class, 'version']);
            Route::post('{id}/duplicate', [TemplateController::class, 'duplicate']);
        });
        Route::get('questions', [TemplateController::class, 'questions']);
        Route::post('questions', [TemplateController::class, 'storeQuestion']);
        Route::patch('questions/{id}', [TemplateController::class, 'updateQuestion']);
        Route::delete('questions/{id}', [TemplateController::class, 'deleteQuestion']);
        Route::get('reports', [ResultsController::class, 'mine']);
        Route::get('reports/{id}/download', [ResultsController::class, 'download']);
        Route::get('events', [LiveController::class, 'events']);
        Route::post('events', [LiveController::class, 'store']);
        Route::get('events/{id}', [LiveController::class, 'show']);
        Route::patch('events/{id}', [LiveController::class, 'update']);
        Route::get('events/{id}/sessions', [LiveController::class, 'sessions']);
        Route::post('events/{id}/sessions', [LiveController::class, 'createSession']);
        Route::post('sessions/{id}/activate', [LiveController::class, 'activate']);
        Route::post('sessions/{id}/close', [LiveController::class, 'close']);
        Route::get('sessions/{id}/state', [LiveController::class, 'state']);
        Route::get('organizations', [GovernanceController::class, 'organizations']);
        Route::post('organizations', [GovernanceController::class, 'createOrganization']);
        Route::get('organizations/{id}/members', [GovernanceController::class, 'members']);
        Route::post('organizations/{id}/members', [GovernanceController::class, 'addMember']);
        Route::patch('organizations/{id}/members', [GovernanceController::class, 'updateMember']);
        Route::get('frameworks', [GovernanceController::class, 'frameworks']);
        Route::post('frameworks', [GovernanceController::class, 'saveFramework']);
        Route::patch('frameworks/{id}', [GovernanceController::class, 'saveFramework']);
        Route::post('abuse', [GovernanceController::class, 'reportAbuse']);
        Route::prefix('admin')->middleware('platform.admin')->group(function () {
            Route::get('overview', [GovernanceController::class, 'overview']);
            Route::get('users', [GovernanceController::class, 'users']);
            Route::patch('users/{id}', [GovernanceController::class, 'updateUser'])->whereNumber('id');
            Route::get('abuse', [GovernanceController::class, 'abuse']);
            Route::post('abuse', [GovernanceController::class, 'resolveAbuse']);
            Route::get('audit-logs', [GovernanceController::class, 'auditLogs']);
        });
    });
    Route::get('public/events/{slug}', [LiveController::class, 'publicEvent'])->middleware('throttle:public-read');
    Route::get('public/live/{code}', [LiveController::class, 'publicSession'])->middleware('throttle:public-read');
    Route::post('public/live/{code}/submit', [LiveController::class, 'submit'])->middleware(['anonymous.privacy', 'throttle:public-submit']);
    Route::prefix('public/assessments')->group(function () {
        Route::get('{slug}', [PublicAssessmentController::class, 'show'])->middleware('throttle:public-read');
        Route::middleware(['throttle:public-submit', 'anonymous.privacy'])->group(function () {
            Route::post('{slug}/attachments', [PublicAttachmentController::class, 'store']);
            Route::post('{slug}/verify', [ParticipationController::class, 'verify']);
            Route::post('{slug}/submit', [PublicAssessmentController::class, 'submit']);
            Route::post('{slug}/receipt', [PublicAssessmentController::class, 'receipt']);
        });
    });
});
