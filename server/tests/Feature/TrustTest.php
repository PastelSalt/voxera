<?php

namespace Tests\Feature;

use App\Jobs\GenerateAssessmentReport;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class TrustTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    private function readyDraft(array $configuration): string
    {
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => 'fully_anonymous'])
            ->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => $configuration])->assertOk();
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [
            ['title' => 'Section', 'questions' => [['title' => 'Question', 'question_type' => 'rating_scale']]],
        ]])->assertOk();

        return $id;
    }

    public function test_publishing_needs_to_say_who_is_asking_and_how_long_answers_are_kept(): void
    {
        $this->creator();
        foreach (['controller_name', 'controller_contact', 'retention_days', 'consent_notice'] as $missing) {
            $configuration = array_diff_key($this->about(), [$missing => true]);
            $id = $this->readyDraft($configuration);

            $this->postJson("/api/v1/assessments/$id/publish")->assertStatus(422)->assertJsonValidationErrors("configuration.$missing");
        }
        $this->postJson('/api/v1/assessments/'.$this->readyDraft($this->about()).'/publish')->assertOk();
    }

    public function test_participants_are_told_who_is_asking(): void
    {
        $this->creator();
        [, $slug] = $this->published();
        [, $live] = $this->published(execution: 'live');

        $this->getJson("/api/v1/public/assessments/$slug")->assertOk()
            ->assertJsonPath('about.controller_name', 'Demo Research Team')
            ->assertJsonPath('about.controller_contact', 'research@example.test')
            ->assertJsonPath('about.retention_days', 90)
            ->assertJsonPath('about.min_group_size', 5);
    }

    public function test_the_stated_controller_cannot_be_removed_or_renamed_under_participants(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published();
        $version = fn () => $this->getJson("/api/v1/assessments/$id")->json('version');

        foreach (['controller_name', 'controller_contact', 'retention_days'] as $field) {
            $this->patchJson("/api/v1/assessments/$id", ['version' => $version(), 'configuration' => [$field => null]])->assertStatus(422);
        }
        $this->patchJson("/api/v1/assessments/$id", ['version' => $version(), 'configuration' => ['controller_name' => 'Renamed team']])->assertOk();
        $this->submit($slug, $question)->assertCreated();
        $this->patchJson("/api/v1/assessments/$id", ['version' => $version(), 'configuration' => ['controller_name' => 'Another team']])->assertStatus(409);
        $this->patchJson("/api/v1/assessments/$id", ['version' => $version(), 'configuration' => ['controller_contact' => 'new@example.test']])->assertOk();
    }

    public function test_a_copy_keeps_who_is_asking(): void
    {
        $this->creator();
        [$id] = $this->published();

        $copy = $this->postJson("/api/v1/assessments/$id/duplicate")->assertCreated()->json('id');

        $this->getJson("/api/v1/assessments/$copy")->assertJsonPath('configuration.controller_name', 'Demo Research Team')
            ->assertJsonPath('configuration.controller_contact', 'research@example.test');
    }

    public function test_the_minimum_group_is_never_below_three(): void
    {
        $this->creator();
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => 'fully_anonymous'])->assertCreated()->json('id');

        foreach (['min_group_size', 'comment_min_group_size'] as $field) {
            $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => [$field => 2]])->assertStatus(422);
        }
        $this->getJson("/api/v1/assessments/$id")->assertJsonPath('configuration.min_group_size', 5)
            ->assertJsonPath('configuration.comment_min_group_size', 10);
    }

    public function test_thresholds_cannot_be_lowered_after_publishing(): void
    {
        $this->creator();
        [$id] = $this->published();

        foreach (['min_group_size' => 4, 'comment_min_group_size' => 9] as $field => $value) {
            $version = $this->getJson("/api/v1/assessments/$id")->json('version');
            $this->patchJson("/api/v1/assessments/$id", ['version' => $version, 'configuration' => [$field => $value]])->assertStatus(409);
        }
    }

    public function test_written_answers_need_a_larger_group_than_totals(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->published(type: 'short_answer', configuration: ['min_group_size' => 3, 'comment_min_group_size' => 4]);
        foreach (range(1, 3) as $n) {
            $this->submit($slug, $question, answer: "Comment $n")->assertCreated();
        }
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $this->getJson("/api/v1/assessments/$id/analytics")->assertJsonPath('suppressed', false)
            ->assertJsonPath('comments_withheld', true)->assertJsonPath('comment_min_group_size', 4);
        $rows = $this->getJson("/api/v1/assessments/$id/responses")->assertOk()->assertJsonPath('comments_withheld', true);
        $this->assertCount(3, $rows->json('data'));
        $this->assertStringNotContainsString('Comment', json_encode($rows->json('data')));
        foreach (['csv', 'xlsx'] as $format) {
            $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => $format])->assertStatus(202)->json('report_id');
            (new GenerateAssessmentReport($report))->handle(app(ResultPrivacy::class));
        }
        $csv = collect(Storage::disk('local')->files('reports'))->first(fn ($file) => str_ends_with($file, '.csv'));
        $this->assertStringNotContainsString('Comment', Storage::disk('local')->get($csv));
    }

    public function test_written_answers_appear_once_enough_people_answered(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published(type: 'short_answer', configuration: ['min_group_size' => 3, 'comment_min_group_size' => 3]);
        foreach (range(1, 3) as $n) {
            $this->submit($slug, $question, answer: "Comment $n")->assertCreated();
        }
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $rows = $this->getJson("/api/v1/assessments/$id/responses")->assertOk()->assertJsonPath('comments_withheld', false);
        $this->assertStringContainsString('Comment 2', json_encode($rows->json('data')));
    }

    public function test_an_upload_cannot_be_downloaded_below_the_comment_minimum(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->published(type: 'file_attachment', configuration: ['min_group_size' => 3, 'comment_min_group_size' => 4]);
        foreach (range(1, 3) as $n) {
            $this->flushHeaders();
            $file = $this->postJson("/api/v1/public/assessments/$slug/attachments",
                ['file' => UploadedFile::fake()->createWithContent('proof.pdf', "%PDF-1.4\nTest $n\n%%EOF")])->assertCreated()->json('attachment_id');
            $this->submit($slug, $question, answer: [$file])->assertCreated();
        }
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $this->getJson("/api/v1/assessments/$id/attachments/$file")->assertStatus(423);
        $this->getJson("/api/v1/assessments/$id/responses")->assertOk()->assertJsonPath('attachments', []);
    }

    public function test_encrypted_written_answers_wait_for_the_comment_minimum(): void
    {
        $this->creator();
        [$id] = $this->published(type: 'short_answer');
        DB::table('assessment_configurations')->where('assessment_id', $id)->update(['e2ee_enabled' => true]);
        DB::table('assessments')->where('id', $id)->update(['status' => 'closed', 'accepted_responses_count' => 9]);

        $this->getJson("/api/v1/assessments/$id/responses")->assertStatus(423);

        DB::table('assessments')->where('id', $id)->update(['accepted_responses_count' => 10]);
        $this->getJson("/api/v1/assessments/$id/responses")->assertOk();
    }

    public function test_stored_thresholds_below_three_are_raised(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            $this->markTestSkipped('PostgreSQL already refuses such a value.');
        }
        $this->creator();
        [$id] = $this->published();
        DB::table('assessment_configurations')->where('assessment_id', $id)->update(['min_group_size' => 1]);

        (require database_path('migrations/2026_12_22_000007_raise_anonymity_floor.php'))->up();

        $this->assertSame(3, (int) DB::table('assessment_configurations')->where('assessment_id', $id)->value('min_group_size'));
    }
}
