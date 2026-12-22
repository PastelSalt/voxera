<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\QueuedResetPassword;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AccountAndMaintenanceAuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_email_verification_and_password_reset_revoke_tokens(): void
    {
        $verification = null;
        Mail::shouldReceive('raw')->once()->andReturnUsing(function (string $message) use (&$verification) {
            preg_match('~/verify-email/([A-Za-z0-9]+)~', $message, $matches);
            $verification = $matches[1] ?? null;
        });
        Notification::fake();
        $registered = $this->postJson('/api/v1/auth/register', [
            'name' => 'Audit Creator', 'email' => 'audit@example.test',
            'password' => 'OriginalPass123!', 'password_confirmation' => 'OriginalPass123!',
        ])->assertAccepted();
        $this->assertNotNull($verification);
        $registered = $this->postJson('/api/v1/auth/login', ['email' => 'audit@example.test', 'password' => 'OriginalPass123!'])->assertOk()->json();
        $this->postJson('/api/v1/auth/email/verify/'.$verification)->assertOk();
        $this->postJson('/api/v1/auth/email/verify/'.$verification)->assertGone();
        $this->postJson('/api/v1/auth/password/forgot', ['email' => 'audit@example.test'])->assertAccepted();
        $user = User::where('email', 'audit@example.test')->firstOrFail();
        $reset = null;
        Notification::assertSentTo($user, QueuedResetPassword::class, function ($notification) use (&$reset) {
            $reset = $notification->token;

            return true;
        });
        $this->assertNotNull($reset);
        $this->postJson('/api/v1/auth/password/reset', [
            'email' => 'audit@example.test', 'token' => $reset,
            'password' => 'ReplacementPass123!', 'password_confirmation' => 'ReplacementPass123!',
        ])->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->withToken($registered['token'])->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', ['email' => 'audit@example.test', 'password' => 'ReplacementPass123!'])
            ->assertOk();
    }

    public function test_maintenance_opens_scheduled_sessions_and_purges_expired_responses(): void
    {
        $this->seed(DemoDataSeeder::class);
        $feedback = DB::table('assessments')->where('slug', 'demo-feedback')->value('id');
        $draft = DB::table('assessments')->where('slug', 'demo-draft')->value('id');
        DB::table('assessments')->where('id', $feedback)->update(['status' => 'closed', 'closed_at' => now()->subDays(3)]);
        DB::table('assessment_configurations')->where('assessment_id', $feedback)->update(['retention_days' => 1]);
        DB::table('assessments')->where('id', $draft)->update(['status' => 'scheduled', 'starts_at' => now()->subMinute(), 'ends_at' => now()->addHour()]);
        $this->artisan('voxera:maintain')->assertSuccessful();
        $this->assertDatabaseHas('assessments', ['id' => $draft, 'status' => 'published']);
        $this->assertDatabaseHas('assessments', ['id' => $feedback, 'accepted_responses_count' => 0]);
        $this->assertDatabaseMissing('encrypted_responses', ['assessment_id' => $feedback]);
    }
}
