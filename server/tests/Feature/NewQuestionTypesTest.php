<?php

namespace Tests\Feature;

use App\Jobs\GenerateAssessmentReport;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class NewQuestionTypesTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    private const GRID = ['rows' => ['Pace', 'Room'], 'columns' => ['Poor', 'Fine', 'Good']];

    /** @return array{string, string, string} assessment id, slug, question id */
    private function survey(string $type, array $config = [], bool $required = true): array
    {
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => 'fully_anonymous'])->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => $this->about() + ['min_group_size' => 3]])->assertOk();
        $this->sections($id, $type, $config, 2, $required)->assertOk();
        $slug = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug');

        return [$id, $slug, DB::table('assessment_questions')->where('assessment_id', $id)->value('id')];
    }

    private function sections(string $id, string $type, array $config, int $version, bool $required = true): TestResponse
    {
        return $this->putJson("/api/v1/assessments/$id/sections", ['version' => $version, 'sections' => [['title' => 'Section', 'questions' => [
            ['title' => 'Question', 'question_type' => $type, 'required' => $required, 'config_json' => $config],
        ]]]]);
    }

    public function test_a_number_answer_stays_inside_its_limits(): void
    {
        $this->creator();
        [, $slug, $question] = $this->survey('number', ['min' => 0, 'max' => 100]);

        foreach (['42', 101, -1, true] as $wrong) {
            $this->submit($slug, $question, answer: $wrong)->assertUnprocessable();
        }
        $this->submit($slug, $question, answer: 42.5)->assertCreated();
        $this->submit($slug, $question, answer: 0)->assertCreated();
    }

    public function test_a_whole_number_question_refuses_fractions(): void
    {
        $this->creator();
        [, $slug, $question] = $this->survey('number', ['integer' => true]);

        $this->submit($slug, $question, answer: 1.5)->assertUnprocessable();
        $this->submit($slug, $question, answer: 3)->assertCreated();
    }

    public function test_number_results_show_only_a_count_and_an_average(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->survey('number');
        foreach ([1, 2, 6] as $value) {
            $this->submit($slug, $question, answer: $value)->assertCreated();
        }
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $this->assertEquals([$question => ['count' => 3, 'average' => 3, 'opted_out' => 0]], $this->getJson("/api/v1/assessments/$id/analytics")->json('numbers'));
    }

    public function test_a_time_answer_is_hours_and_minutes(): void
    {
        $this->creator();
        [, $slug, $question] = $this->survey('time');

        foreach (['24:00', '9:30', '09:60', 930] as $wrong) {
            $this->submit($slug, $question, answer: $wrong)->assertUnprocessable();
        }
        $this->submit($slug, $question, answer: '23:59')->assertCreated();
    }

    public function test_a_required_grid_needs_every_row_and_only_offered_choices(): void
    {
        $this->creator();
        [, $slug, $question] = $this->survey('matrix', self::GRID);

        foreach ([['Pace' => 'Good'], ['Pace' => 'Good', 'Room' => 'Great'], ['Pace' => 'Good', 'Room' => 'Fine', 'Food' => 'Good'], 'Good'] as $wrong) {
            $this->submit($slug, $question, answer: $wrong)->assertUnprocessable();
        }
        $this->submit($slug, $question, answer: ['Pace' => 'Good', 'Room' => 'Fine'])->assertCreated();
    }

    public function test_an_optional_grid_may_be_answered_in_part(): void
    {
        $this->creator();
        [, $slug, $question] = $this->survey('matrix', self::GRID, required: false);

        $this->submit($slug, $question, answer: ['Room' => 'Poor'])->assertCreated();
    }

    public function test_grid_results_count_each_row(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->survey('matrix', self::GRID);
        foreach (['Good', 'Good', 'Poor'] as $pace) {
            $this->submit($slug, $question, answer: ['Pace' => $pace, 'Room' => 'Fine'])->assertCreated();
        }
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $counts = $this->getJson("/api/v1/assessments/$id/analytics")->json("matrices.$question");
        $this->assertEquals(['Pace' => ['Good' => 2, 'Poor' => 1], 'Room' => ['Fine' => 3]], $counts);

        $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(202)->json('report_id');
        (new GenerateAssessmentReport($report))->handle(app(ResultPrivacy::class));
        $csv = Storage::disk('local')->get("reports/$report.csv");
        $this->assertStringContainsString("{$question}[Pace],{$question}[Room]", $csv);
        $this->assertStringContainsString('Poor,Fine', $csv);
    }

    public function test_impossible_settings_are_refused(): void
    {
        $this->creator();
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => 'fully_anonymous'])->assertCreated()->json('id');

        foreach ([
            ['matrix', ['columns' => ['A', 'B']]], ['matrix', ['rows' => ['One'], 'columns' => ['A']]],
            ['matrix', ['rows' => ['One', 'One'], 'columns' => ['A', 'B']]], ['number', ['min' => 5, 'max' => 1]],
            ['number', ['integer' => 'sometimes']],
        ] as [$type, $config]) {
            $this->sections($id, $type, $config, 1)->assertUnprocessable();
        }
    }
}
