<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class QuestionTypeAuditTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    public static function questionTypes(): array
    {
        return [
            'choice' => ['multiple_choice', ['options' => ['A', 'B']], 'A', 'C'],
            'multi-select' => ['multiple_select', ['options' => ['A', 'B', 'C'], 'min_select' => 1, 'max_select' => 2], ['A', 'B'], ['A', 'A']],
            'short text' => ['short_answer', ['max_length' => 5], 'Hello', 'Too long'],
            'long text' => ['long_answer', ['min_length' => 3], 'Detailed feedback', 'Hi'],
            'boolean' => ['true_false', [], false, 'false'],
            'yes no na' => ['yes_no_na', [], 'na', 'maybe'],
            'rating' => ['rating_scale', ['max_rating' => 5], 5, 6],
            'likert' => ['likert_scale', ['scale_points' => ['Low', 'Medium', 'High']], 'High', 'Unknown'],
            'linear' => ['linear_scale', ['min' => 0, 'max' => 10], 7, 11],
            'dropdown' => ['dropdown', ['options' => ['A', 'B']], 'B', 'C'],
            'checkbox' => ['checkbox', [], true, 'yes'],
            'date' => ['date', ['min_date' => '2026-01-01', 'max_date' => '2026-12-31'], '2026-06-15', '2026-02-30'],
            'ranking' => ['ranking', ['options' => ['A', 'B', 'C']], ['C', 'A', 'B'], ['A', 'A', 'B']],
        ];
    }

    #[DataProvider('questionTypes')]
    public function test_authoring_and_submission_rules(string $type, array $config, mixed $valid, mixed $invalid): void
    {
        Sanctum::actingAs(User::factory()->create(['email_verified_at' => now()]));
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Type audit', 'participation_mode' => 'fully_anonymous'])
            ->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => $this->about()])->assertOk();
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [
            ['title' => 'Section', 'questions' => [['title' => 'Question', 'question_type' => $type, 'config_json' => $config, 'required' => true]]],
        ]])->assertOk();
        $slug = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug');
        $question = DB::table('assessment_questions')->where('assessment_id', $id)->value('id');
        $url = "/api/v1/public/assessments/$slug/submit";
        $this->postJson($url, ['answers' => [$question => $invalid]], ['Idempotency-Key' => (string) Str::uuid()])->assertUnprocessable();
        $this->postJson($url, ['answers' => [$question => $valid]], ['Idempotency-Key' => (string) Str::uuid()])->assertCreated();
        $this->assertDatabaseCount('encrypted_responses', 1);
    }

    public function test_conditional_cycles_and_stale_edits_are_rejected(): void
    {
        Sanctum::actingAs(User::factory()->create(['email_verified_at' => now()]));
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Visibility audit', 'participation_mode' => 'fully_anonymous'])
            ->assertCreated()->json('id');
        $sections = [['title' => 'Section', 'questions' => [
            ['id' => 'a', 'title' => 'First', 'question_type' => 'short_answer', 'visibility_rule' => ['question_id' => 'b', 'value' => 'yes']],
            ['id' => 'b', 'title' => 'Second', 'question_type' => 'short_answer', 'visibility_rule' => ['question_id' => 'a', 'value' => 'yes']],
        ]]];
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 1, 'sections' => $sections])->assertUnprocessable();
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'title' => 'Updated'])->assertOk();
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'title' => 'Stale'])->assertConflict();
    }
}
