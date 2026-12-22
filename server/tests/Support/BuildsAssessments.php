<?php

namespace Tests\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;

trait BuildsAssessments
{
    protected function creator(): User
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        Sanctum::actingAs($user);

        return $user;
    }

    /** @return array<string, mixed> the settings an assessment needs before it can be published */
    protected function about(): array
    {
        return ['consent_notice' => 'Consent', 'controller_name' => 'Demo Research Team',
            'controller_contact' => 'research@example.test', 'retention_days' => 90];
    }

    /** @return array{string, string, string} assessment id, slug, question id */
    protected function published(string $mode = 'fully_anonymous', array $configuration = [], string $execution = 'structured', string $type = 'rating_scale'): array
    {
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => $mode, 'execution_mode' => $execution])
            ->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1,
            'configuration' => $configuration + $this->about()])->assertOk();
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [
            ['title' => 'Section', 'questions' => [['title' => 'Question', 'question_type' => $type, 'required' => true]]],
        ]])->assertOk();
        $slug = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug');

        return [$id, $slug, DB::table('assessment_questions')->where('assessment_id', $id)->value('id')];
    }

    /** Adds blank answers, so that the group is large enough for results and written answers to be shown. */
    protected function crowd(string $assessment, int $others = 10): void
    {
        DB::table('encrypted_responses')->insert(array_map(fn () => ['id' => (string) Str::uuid(), 'assessment_id' => $assessment,
            'is_encrypted' => false, 'payload_json' => '{}', 'submitted_at' => now()->startOfDay()], range(1, $others)));
        DB::table('assessments')->where('id', $assessment)->increment('accepted_responses_count', $others);
    }

    protected function invite(string $assessment, string $participant): string
    {
        return $this->postJson("/api/v1/assessments/$assessment/memberships", ['memberships' => [['participant_identifier' => $participant]]])
            ->assertCreated()->json('invitations.0.credential_code');
    }

    protected function submit(string $slug, string $question, ?string $token = null, mixed $answer = 4): TestResponse
    {
        // The test client keeps headers between requests, so a previous token must be cleared.
        $this->flushHeaders();

        return $this->postJson("/api/v1/public/assessments/$slug/submit", ['answers' => [$question => $answer]],
            ['Idempotency-Key' => (string) Str::uuid()] + ($token ? ['Authorization' => 'Bearer '.$token] : []));
    }
}
