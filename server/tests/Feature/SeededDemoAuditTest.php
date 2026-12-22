<?php

namespace Tests\Feature;

use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class SeededDemoAuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_seed_is_repeatable_and_supports_real_token_login(): void
    {
        Queue::fake();
        $this->seed(DemoDataSeeder::class);
        $this->seed(DemoDataSeeder::class);
        $this->assertDatabaseCount('users', 3);
        $this->assertDatabaseCount('assessments', 8);
        $this->assertDatabaseCount('encrypted_responses', 58);
        $this->assertDatabaseCount('organization_members', 2);
        $this->assertDatabaseCount('template_versions', 4);
        $this->assertDatabaseCount('live_sessions', 1);

        $token = $this->postJson('/api/v1/auth/login', [
            'email' => 'creator@demo.voxera.test', 'password' => 'VoxeraDemo123!',
        ])->assertOk()->json('token');
        $this->withToken($token)->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('user.roles.0', 'creator');
        $this->getJson('/api/v1/admin/overview')->assertForbidden();
        $this->getJson('/api/v1/assessments')->assertOk()->assertJsonPath('summary.total', 8);
        $open = DB::table('assessments')->where('slug', 'demo-feedback')->value('id');
        $this->getJson("/api/v1/assessments/$open/analytics")->assertOk()->assertJsonPath('withheld', 'open');
        $id = DB::table('assessments')->where('slug', 'demo-closed')->value('id');
        $this->getJson("/api/v1/assessments/$id/analytics")->assertOk()
            ->assertJsonPath('suppressed', false)->assertJsonPath('accepted_responses_count', 6);
        $this->postJson('/api/v1/auth/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_seeded_public_and_live_submissions(): void
    {
        Queue::fake();
        $this->seed(DemoDataSeeder::class);
        $id = DB::table('assessments')->where('slug', 'demo-feedback')->value('id');
        $question = DB::table('assessment_questions')->where('assessment_id', $id)->value('id');
        $this->getJson('/api/v1/public/assessments/demo-feedback')->assertOk()->assertJsonPath('status', 'open');
        $this->getJson('/api/v1/public/assessments/demo-draft')->assertNotFound();
        $key = (string) Str::uuid();
        $payload = ['answers' => [$question => 4]];
        $first = $this->postJson('/api/v1/public/assessments/demo-feedback/submit', $payload, ['Idempotency-Key' => $key])
            ->assertCreated()->json('reference_code');
        $this->postJson('/api/v1/public/assessments/demo-feedback/submit', $payload, ['Idempotency-Key' => $key])
            ->assertOk()->assertJsonPath('reference_code', $first);
        $this->postJson('/api/v1/public/assessments/demo-feedback/submit', ['answers' => [$question => 5]], ['Idempotency-Key' => $key])
            ->assertConflict();
        $live = DB::table('assessments')->where('slug', 'demo-live')->value('id');
        $liveQuestion = DB::table('assessment_questions')->where('assessment_id', $live)->value('id');
        $this->getJson('/api/v1/public/events/demo-conference')->assertOk();
        $this->getJson('/api/v1/public/live/DEMR23')->assertOk();
        $this->postJson('/api/v1/public/live/DEMR23/submit', ['answers' => [$liveQuestion => 3]], ['Idempotency-Key' => (string) Str::uuid()])
            ->assertCreated();
        $this->assertDatabaseHas('encrypted_responses', ['assessment_id' => $live, 'respondent_user_id' => null]);
    }

    public function test_seeded_admin_can_moderate_without_reading_creator_results(): void
    {
        $this->seed(DemoDataSeeder::class);
        $token = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@demo.voxera.test', 'password' => 'VoxeraDemo123!',
        ])->assertOk()->json('token');
        $this->withToken($token)->getJson('/api/v1/admin/overview')->assertOk();
        $id = DB::table('assessments')->where('slug', 'demo-feedback')->value('id');
        $this->getJson("/api/v1/assessments/$id/responses")->assertForbidden();
        $case = $this->postJson('/api/v1/abuse', ['assessment_id' => $id, 'reason' => 'Demonstration report for audit.'])
            ->assertCreated()->json('id');
        $this->postJson('/api/v1/admin/abuse', ['case_id' => $case, 'action' => 'dismiss', 'resolution_note' => 'Reviewed and dismissed.'])
            ->assertOk();
        $this->getJson('/api/v1/admin/audit-logs')->assertOk();
    }
}
