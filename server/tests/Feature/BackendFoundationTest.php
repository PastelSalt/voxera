<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class BackendFoundationTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    public function test_authentication_and_error_envelope(): void
    {
        Mail::fake();
        $this->postJson('/api/v1/auth/register', ['name' => 'Creator', 'email' => 'Creator@example.test',
            'password' => 'StrongPass123!', 'password_confirmation' => 'StrongPass123!'])
            ->assertAccepted();
        $this->assertDatabaseHas('users', ['email' => 'creator@example.test']);
        $this->postJson('/api/v1/auth/login', ['email' => 'creator@example.test', 'password' => 'wrong'])
            ->assertUnauthorized()->assertJsonPath('code', 'invalid_credentials');
        $this->getJson('/api/v1/missing')->assertNotFound()->assertJsonStructure(['code', 'message', 'errors', 'request_id']);
    }

    public function test_publish_and_idempotent_submission(): void
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        Sanctum::actingAs($user);
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Feedback', 'participation_mode' => 'fully_anonymous'])
            ->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => ['consent_notice' => 'Please consent.', 'response_capacity' => 2] + $this->about()])
            ->assertOk();
        $this->postJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [['title' => 'Section',
            'questions' => [['title' => 'Feedback', 'question_type' => 'short_answer', 'required' => true]]]]])->assertOk();
        $item = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json();
        $question = DB::table('assessment_questions')->where('assessment_id', $id)->value('id');
        $key = (string) Str::uuid();
        $url = '/api/v1/public/assessments/'.$item['slug'].'/submit';
        $payload = ['answers' => [$question => 'Helpful']];
        $first = $this->postJson($url, $payload, ['Idempotency-Key' => $key])->assertCreated()->json('reference_code');
        $this->postJson($url, $payload, ['Idempotency-Key' => $key])->assertOk()->assertJsonPath('reference_code', $first);
        $this->assertDatabaseCount('encrypted_responses', 1);
        $this->assertDatabaseHas('encrypted_responses', ['assessment_id' => $id, 'respondent_user_id' => null]);
    }
}
