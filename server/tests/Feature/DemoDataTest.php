<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\AnswerValidator;
use App\Modules\Assessments\Services\QuestionSchema;
use App\Modules\Assessments\Services\ResultPrivacy;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DemoDataTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake(config('voxera.disk'));
        $this->seed(DemoDataSeeder::class);
    }

    public function test_the_demo_uses_every_question_type(): void
    {
        $used = DB::table('assessment_questions')->distinct()->pluck('question_type')->sort()->values()->all();

        $this->assertSame(collect(QuestionSchema::TYPES)->sort()->values()->all(), $used);
    }

    public function test_every_demo_answer_would_have_been_accepted(): void
    {
        $validator = app(AnswerValidator::class);
        foreach (Assessment::with('configuration')->get() as $assessment) {
            $rows = DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->get();
            $this->assertSame($assessment->accepted_responses_count, $rows->count(), $assessment->title);
            foreach ($rows as $row) {
                $this->assertNull($row->respondent_user_id);
                $validator->validate($assessment, json_decode($row->payload_json, true));
            }
        }
    }

    public function test_a_closed_demo_review_shows_results_and_written_answers(): void
    {
        $privacy = app(ResultPrivacy::class);
        $review = Assessment::with('configuration')->where('slug', 'demo-course-review')->firstOrFail();

        $this->assertNull($privacy->withheld($review));
        $this->assertSame([], $privacy->withheldQuestions($review));
        $this->assertGreaterThanOrEqual(12, $review->accepted_responses_count);
        $this->assertNotEmpty($privacy->summary($review)['matrices']);
    }

    public function test_two_runs_of_the_review_can_be_compared(): void
    {
        $lineage = fn (string $slug) => DB::table('assessments')->join('template_versions', 'template_versions.id', '=', 'assessments.template_version_id')
            ->where('slug', $slug)->value('template_id');

        $this->assertNotNull($lineage('demo-course-review'));
        $this->assertSame($lineage('demo-course-review'), $lineage('demo-course-review-before'));
    }

    public function test_the_other_screens_have_something_to_show(): void
    {
        foreach (['assessment_memberships', 'question_bank', 'templates', 'frameworks', 'reports', 'audit_logs', 'abuse_cases'] as $table) {
            $this->assertGreaterThan(0, DB::table($table)->count(), $table);
        }
        $this->assertGreaterThan(1, DB::table('organization_members')->count());
    }

    public function test_the_list_says_how_many_questions_each_assessment_has(): void
    {
        $this->actingAs(User::where('email', 'creator@demo.voxera.test')->firstOrFail(), 'sanctum');

        $counts = collect($this->getJson('/api/v1/assessments?per_page=50')->assertOk()->json('data'))->pluck('questions_count', 'slug');

        $this->assertSame(10, $counts['demo-course-review']);
        $this->assertSame(1, $counts['demo-feedback']);
    }

    public function test_seeding_twice_changes_nothing(): void
    {
        $count = fn () => [DB::table('assessments')->count(), DB::table('encrypted_responses')->count(), DB::table('reports')->count()];
        $first = $count();
        $this->seed(DemoDataSeeder::class);

        $this->assertSame($first, $count());
    }
}
