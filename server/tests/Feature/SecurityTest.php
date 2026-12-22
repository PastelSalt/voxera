<?php

namespace Tests\Feature;

use App\Http\Controllers\Api\V1\AuthController;
use App\Models\User;
use App\Providers\AppServiceProvider;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    public function test_login_attempts_are_limited_per_address_and_per_account(): void
    {
        // Many accounts from one address.
        for ($i = 0; $i < 30; $i++) {
            $this->login("person$i@example.test")->assertUnauthorized();
        }
        $this->login('person30@example.test')->assertTooManyRequests();

        // One account from many addresses.
        for ($i = 0; $i < 20; $i++) {
            $this->login('target@example.test', "203.0.113.$i")->assertUnauthorized();
        }
        $this->login('target@example.test', '203.0.113.99')->assertTooManyRequests();
    }

    public function test_a_classroom_behind_one_address_can_take_part(): void
    {
        $this->creator();
        [, $slug, $question] = $this->published();

        for ($i = 0; $i < 40; $i++) {
            $this->getJson("/api/v1/public/assessments/$slug")->assertOk();
            $this->submit($slug, $question)->assertCreated();
        }
    }

    public function test_live_participants_are_limited_by_their_own_address(): void
    {
        Queue::fake();
        $this->creator();
        [$id, , $question] = $this->published(execution: 'live');
        DB::table('live_sessions')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $id, 'title' => 'Talk', 'code' => 'ABC234',
            'status' => 'active', 'created_at' => now(), 'updated_at' => now()]);
        $send = fn (string $address) => $this->withServerVariables(['REMOTE_ADDR' => $address])
            ->postJson('/api/v1/public/live/ABC234/submit', ['answers' => [$question => 4]], ['Idempotency-Key' => (string) Str::uuid()]);

        for ($i = 0; $i < 300; $i++) {
            $send('198.51.100.1');
        }
        $send('198.51.100.1')->assertTooManyRequests();
        $send('198.51.100.2')->assertCreated();
    }

    public function test_a_trusted_proxy_supplies_the_visitor_address(): void
    {
        config(['voxera.trusted_proxies' => '*']);
        $this->app->getProvider(AppServiceProvider::class)->boot();

        for ($i = 0; $i < 30; $i++) {
            $this->withHeaders(['X-Forwarded-For' => '198.51.100.7'])->login("person$i@example.test")->assertUnauthorized();
        }
        $this->flushHeaders();
        $this->withHeaders(['X-Forwarded-For' => '198.51.100.8'])->login('other@example.test')->assertUnauthorized();
    }

    public function test_rotating_the_encryption_key_needs_the_password(): void
    {
        $this->creator();
        $key = random_bytes(32);
        $body = ['public_key_b64' => base64_encode($key), 'fingerprint' => hash('sha256', $key)];

        $this->postJson('/api/v1/settings/keys', $body)->assertForbidden();
        $this->postJson('/api/v1/settings/keys', $body + ['current_password' => 'wrong'])->assertForbidden();
        $this->postJson('/api/v1/settings/keys', $body + ['current_password' => 'password'])->assertCreated();
    }

    public function test_an_unknown_email_costs_as_much_to_check_as_a_known_one(): void
    {
        $this->assertSame(Hash::info(User::factory()->create()->password)['options'], Hash::info(AuthController::dummyHash())['options']);
    }

    public function test_registration_answers_the_same_for_a_new_and_a_taken_email(): void
    {
        Mail::fake();
        User::factory()->create(['email' => 'taken@example.test']);
        $register = fn (string $email) => $this->postJson('/api/v1/auth/register', ['name' => 'Creator', 'email' => $email,
            'password' => 'StrongPass123!', 'password_confirmation' => 'StrongPass123!']);

        $new = $register('new@example.test')->assertAccepted();
        $taken = $register('Taken@example.test')->assertAccepted();

        $this->assertSame($new->getContent(), $taken->getContent());
        $this->assertDatabaseCount('users', 2);
        $this->assertDatabaseCount('personal_access_tokens', 0);
        // A weak password is still reported, whether or not the email exists.
        $this->postJson('/api/v1/auth/register', ['name' => 'Creator', 'email' => 'taken@example.test',
            'password' => 'short', 'password_confirmation' => 'short'])->assertUnprocessable();
    }

    public function test_an_account_is_created_even_when_mail_is_down(): void
    {
        config(['queue.default' => 'database', 'mail.default' => 'smtp', 'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 1]);

        $this->postJson('/api/v1/auth/register', ['name' => 'Creator', 'email' => 'new@example.test',
            'password' => 'StrongPass123!', 'password_confirmation' => 'StrongPass123!'])->assertAccepted();
        $this->assertDatabaseHas('users', ['email' => 'new@example.test']);
        Sanctum::actingAs(User::where('email', 'new@example.test')->firstOrFail());
        $this->postJson('/api/v1/auth/email/resend')->assertAccepted();
        $this->postJson('/api/v1/auth/password/forgot', ['email' => 'new@example.test'])->assertAccepted();

        $this->assertSame(3, DB::table('jobs')->count());
        // The queue holds the links, so it must not hold them in readable form.
        $this->assertStringNotContainsString('verify-email', DB::table('jobs')->pluck('payload')->implode(''));
    }

    public function test_a_failed_login_is_recorded_without_the_email(): void
    {
        $user = User::factory()->create(['email' => 'known@example.test']);
        $this->login('known@example.test')->assertUnauthorized();
        $this->login('stranger@example.test')->assertUnauthorized();

        $records = DB::table('audit_logs')->where('action', 'user.login_failed')->get();
        $this->assertCount(2, $records);
        $this->assertTrue($records->contains('actor_user_id', $user->id));
        $this->assertStringNotContainsString('@', json_encode($records));
    }

    public function test_activity_records_cannot_be_changed_or_removed(): void
    {
        DB::table('audit_logs')->insert(['id' => (string) Str::uuid(), 'actor_user_id' => User::factory()->create()->id,
            'action' => 'user.login', 'subject_id' => '1', 'created_at' => now()]);

        foreach ([fn () => DB::table('audit_logs')->update(['action' => 'nothing']), fn () => DB::table('audit_logs')->delete()] as $attempt) {
            try {
                // A savepoint, so PostgreSQL can carry on after the refusal.
                DB::transaction($attempt);
                $this->fail('The database accepted a change to the activity records.');
            } catch (QueryException $error) {
                $this->assertStringContainsString('append-only', $error->getMessage());
            }
        }
        $this->assertDatabaseHas('audit_logs', ['action' => 'user.login']);
    }

    public function test_only_the_deployed_client_may_call_a_production_api(): void
    {
        $previous = [$_SERVER['APP_ENV'] ?? null, $_SERVER['FRONTEND_URL'] ?? null];
        [$_SERVER['APP_ENV'], $_SERVER['FRONTEND_URL']] = ['production', 'https://app.example.test'];
        try {
            $this->assertSame(['https://app.example.test'], (require config_path('cors.php'))['allowed_origins']);
        } finally {
            [$_SERVER['APP_ENV'], $_SERVER['FRONTEND_URL']] = $previous;
        }
    }

    private function login(string $email, string $address = '192.0.2.10'): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $address])
            ->postJson('/api/v1/auth/login', ['email' => $email, 'password' => 'wrong-password']);
    }
}
