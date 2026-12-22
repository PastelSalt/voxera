<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class CompletenessTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    public function test_a_creator_can_list_the_organizations_they_belong_to(): void
    {
        $this->creator();
        $this->postJson('/api/v1/organizations', ['name' => 'Someone else'])->assertCreated();
        $this->creator();
        $id = $this->postJson('/api/v1/organizations', ['name' => 'My faculty'])->assertCreated()->json('id');

        $this->getJson('/api/v1/organizations')->assertOk()->assertExactJson([['id' => $id, 'name' => 'My faculty', 'org_role' => 'org_admin']]);
    }

    public function test_a_creator_can_list_only_their_own_reports(): void
    {
        Storage::fake('local');
        $this->creator();
        [$other] = $this->published(configuration: ['min_group_size' => 1]);
        $this->postJson("/api/v1/assessments/$other/close")->assertOk();
        $this->postJson("/api/v1/assessments/$other/exports", ['format' => 'csv'])->assertStatus(202);
        $this->creator();
        [$id] = $this->published();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();
        $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(202)->json('report_id');

        $this->getJson('/api/v1/reports')->assertOk()->assertJsonCount(1)->assertJsonPath('0.id', $report)
            ->assertJsonPath('0.assessment_title', 'Survey')->assertJsonMissingPath('0.storage_key');
    }

    public function test_assessments_can_be_listed_by_how_they_run(): void
    {
        $this->creator();
        $this->published();
        [$live] = $this->published(execution: 'live');

        $this->getJson('/api/v1/assessments?execution_mode=live')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $live);
    }

    public function test_a_submission_says_whether_a_receipt_can_be_requested(): void
    {
        $this->creator();
        [, $off, $first] = $this->published(configuration: ['allow_email_receipt' => false]);
        [, $on, $second] = $this->published();

        $this->submit($off, $first)->assertCreated()->assertJsonPath('receipt_available', false);
        $this->submit($on, $second)->assertCreated()->assertJsonPath('receipt_available', true);
    }

    public function test_results_name_the_files_that_answers_point_to(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->published(type: 'file_attachment', configuration: ['min_group_size' => 1]);
        $file = $this->post("/api/v1/public/assessments/$slug/attachments",
            ['file' => UploadedFile::fake()->image('me.png', 8, 8)], ['Accept' => 'application/json'])->assertCreated()->json();
        $this->postJson("/api/v1/public/assessments/$slug/submit", ['answers' => [$question => [$file['attachment_id']]]],
            ['Idempotency-Key' => (string) Str::uuid()])->assertCreated();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $this->getJson("/api/v1/assessments/$id/responses")->assertOk()
            ->assertJsonPath('attachments.'.$file['attachment_id'], $file['filename']);
    }

    public function test_no_more_codes_are_issued_than_the_participant_limit(): void
    {
        $this->creator();
        [$id] = $this->published('anonymous_visible_membership', ['participant_capacity' => 1]);
        $this->invite($id, 'first');

        $this->postJson("/api/v1/assessments/$id/memberships", ['memberships' => [['participant_identifier' => 'second']]])->assertConflict();
    }
}
