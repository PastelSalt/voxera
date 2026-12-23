<?php

namespace Tests\Feature;

use App\Jobs\SendAccountMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Bus;
use Tests\TestCase;

class EmailVerificationSwitchTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'Sufficiently-strong-1';

    protected function setUp(): void
    {
        parent::setUp();
        Bus::fake([SendAccountMail::class]);
    }

    private function register(string $email)
    {
        return $this->postJson('/api/v1/auth/register', ['name' => 'Creator', 'email' => $email,
            'password' => self::PASSWORD, 'password_confirmation' => self::PASSWORD]);
    }

    private function login(string $email)
    {
        return $this->postJson('/api/v1/auth/login', ['email' => $email, 'password' => self::PASSWORD])->assertOk();
    }

    private function createSurvey(User $user)
    {
        return $this->actingAs($user, 'sanctum')->postJson('/api/v1/assessments', ['title' => 'First survey', 'participation_mode' => 'fully_anonymous']);
    }

    public function test_verification_is_required_unless_switched_off(): void
    {
        $this->register('new@example.test')->assertStatus(202)->assertJsonPath('verification_required', true);
        Bus::assertDispatched(SendAccountMail::class);
        $this->assertTrue($this->login('new@example.test')->json('user.needs_email_verification'));
        $this->createSurvey(User::where('email', 'new@example.test')->firstOrFail())->assertForbidden();
    }

    public function test_switched_off_a_new_account_creates_a_survey_without_any_email(): void
    {
        config(['voxera.require_email_verification' => false]);

        $this->register('new@example.test')->assertStatus(202)->assertJsonPath('verification_required', false);
        Bus::assertNotDispatched(SendAccountMail::class);
        $this->assertFalse($this->login('new@example.test')->json('user.needs_email_verification'));

        $user = User::where('email', 'new@example.test')->firstOrFail();
        $this->createSurvey($user)->assertCreated();
        // The address is still recorded as unproven, so switching verification back on asks for it.
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_switched_off_a_new_key_and_a_new_address_need_no_verification(): void
    {
        config(['voxera.require_email_verification' => false]);
        $user = User::create(['name' => 'Creator', 'email' => 'old@example.test', 'password' => self::PASSWORD]);
        $key = random_bytes(32);

        $this->actingAs($user, 'sanctum')->postJson('/api/v1/settings/keys', ['current_password' => self::PASSWORD,
            'public_key_b64' => base64_encode($key), 'fingerprint' => hash('sha256', $key)])->assertSuccessful();
        $this->actingAs($user, 'sanctum')->patchJson('/api/v1/settings/profile', ['name' => 'Creator', 'email' => 'changed@example.test',
            'current_password' => self::PASSWORD])->assertOk()->assertJsonPath('user.needs_email_verification', false);
        Bus::assertNotDispatched(SendAccountMail::class);
    }

    public function test_the_client_can_ask_what_this_server_does_with_email(): void
    {
        config(['mail.default' => 'log', 'voxera.require_email_verification' => false]);
        $this->getJson('/api/v1/features')->assertOk()->assertExactJson(['email_verification' => false, 'sends_email' => false]);

        config(['mail.default' => 'smtp', 'voxera.require_email_verification' => true]);
        $this->getJson('/api/v1/features')->assertOk()->assertExactJson(['email_verification' => true, 'sends_email' => true]);
    }
}
