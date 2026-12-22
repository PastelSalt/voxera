<?php

namespace Tests\Feature;

use App\Jobs\GenerateAssessmentReport;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class OptOutTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    private const OUT = '__opt_out__';

    /**
     * @param  list<array<string, mixed>>  $questions
     * @return array{string, string, list<string>} assessment id, slug, question ids
     */
    private function survey(array $questions, array $configuration = []): array
    {
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => 'fully_anonymous'])->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => $configuration + $this->about() + ['min_group_size' => 3]])->assertOk();
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [['title' => 'Section', 'questions' => $questions]]])->assertOk();
        $slug = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug');

        return [$id, $slug, DB::table('assessment_questions')->where('assessment_id', $id)->orderBy('display_order')->pluck('id')->all()];
    }

    private function question(string $type, array $config = []): array
    {
        return ['title' => 'Question', 'question_type' => $type, 'required' => true, 'config_json' => $config];
    }

    private function answer(string $slug, array $answers): int
    {
        $this->flushHeaders();

        return $this->postJson("/api/v1/public/assessments/$slug/submit", ['answers' => $answers],
            ['Idempotency-Key' => (string) Str::uuid()])->status();
    }

    public function test_declining_satisfies_a_required_question_only_when_it_is_offered(): void
    {
        $this->creator();
        [, $slug, $ids] = $this->survey([
            $this->question('number', ['opt_out' => 'prefer_not']),
            $this->question('multiple_select', ['options' => ['A', 'B'], 'opt_out' => 'dont_know']),
            $this->question('matrix', ['rows' => ['Pace'], 'columns' => ['Poor', 'Good'], 'opt_out' => 'dont_know']),
            $this->question('rating_scale'),
        ]);
        $declined = [$ids[0] => self::OUT, $ids[1] => self::OUT, $ids[2] => ['Pace' => self::OUT], $ids[3] => 4];

        $this->assertSame(422, $this->answer($slug, [$ids[3] => self::OUT] + $declined));
        $this->assertSame(201, $this->answer($slug, $declined));
    }

    public function test_declined_answers_are_counted_apart_and_never_scored(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $ids] = $this->survey([
            $this->question('number', ['opt_out' => 'prefer_not']),
            $this->question('rating_scale', ['opt_out' => 'dont_know', 'scores' => [self::OUT => 100]]),
        ], ['scoring_enabled' => true]);
        foreach ([[10, 1], [20, 1], [self::OUT, self::OUT]] as [$number, $rating]) {
            $this->assertSame(201, $this->answer($slug, [$ids[0] => $number, $ids[1] => $rating]));
        }
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $results = $this->getJson("/api/v1/assessments/$id/analytics")->assertOk();
        $this->assertEquals(['count' => 2, 'average' => 15, 'opted_out' => 1], $results->json("numbers.{$ids[0]}"));
        $this->assertEquals(['1' => 2, self::OUT => 1], $results->json("distributions.{$ids[1]}"));
        $this->assertEquals(0, $results->json('weighted_score_avg'));

        $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(202)->json('report_id');
        (new GenerateAssessmentReport($report))->handle(app(ResultPrivacy::class));
        $csv = Storage::disk('local')->get("reports/$report.csv");
        $this->assertStringContainsString('I prefer not to answer', $csv);
        $this->assertStringContainsString("I don't know", $csv);
        $this->assertStringNotContainsString(self::OUT, $csv);
    }

    public function test_opting_out_is_not_offered_everywhere(): void
    {
        $this->creator();
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => 'fully_anonymous'])->assertCreated()->json('id');

        foreach ([
            ['checkbox', ['opt_out' => 'prefer_not']], ['file_attachment', ['opt_out' => 'prefer_not']],
            ['rating_scale', ['opt_out' => 'whatever']], ['multiple_choice', ['options' => ['A', self::OUT]]],
        ] as [$type, $config]) {
            $this->putJson("/api/v1/assessments/$id/sections", ['version' => 1, 'sections' => [['title' => 'S',
                'questions' => [$this->question($type, $config)]]]])->assertUnprocessable();
        }
    }
}
