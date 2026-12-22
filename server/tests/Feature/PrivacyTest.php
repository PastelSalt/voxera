<?php

namespace Tests\Feature;

use App\Jobs\GenerateAssessmentReport;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class PrivacyTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    public function test_taking_part_writes_no_exact_time(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published('anonymous_visible_membership', ['response_capacity' => 1]);
        $code = $this->invite($id, 'student-a');
        $url = "/api/v1/public/assessments/$slug";

        $this->travelTo(Carbon::parse('2030-01-05 10:07:33'));
        $token = $this->postJson("$url/verify", ['credential_code' => $code])->assertOk()->json('submission_token');
        $reference = $this->submit($slug, $question, $token)->assertCreated()->json('reference_code');
        $this->flushHeaders();
        $this->postJson("$url/receipt", ['reference_code' => $reference, 'email' => 'someone@example.test'])->assertStatus(202);

        foreach (Schema::getTables() as $table) {
            $rows = json_encode(DB::table($table['name'])->get());
            $this->assertDoesNotMatchRegularExpression('/(10:07|10:37):\d\d/', $rows, "{$table['name']} records when someone took part.");
        }
        $this->assertSame('2030-01-05 00:00:00', substr((string) DB::table('encrypted_responses')->value('submitted_at'), 0, 19));
    }

    public function test_the_creator_is_not_shown_when_a_response_arrived(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->published(configuration: ['min_group_size' => 1]);
        $this->submit($slug, $question)->assertCreated();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $this->getJson("/api/v1/assessments/$id/responses")->assertOk()->assertJsonMissingPath('data.0.submitted_at');
        $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(202)->json('report_id');
        (new GenerateAssessmentReport($report))->handle(app(ResultPrivacy::class));
        $this->assertStringNotContainsString('submitted_at', Storage::disk('local')->get("reports/$report.csv"));
    }

    public function test_anonymous_results_are_released_only_after_answering_ends(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->published(configuration: ['min_group_size' => 2]);
        $this->submit($slug, $question)->assertCreated();
        $this->submit($slug, $question)->assertCreated();

        $this->getJson("/api/v1/assessments/$id/analytics")->assertOk()->assertJsonPath('suppressed', true)
            ->assertJsonPath('withheld', 'open')->assertJsonPath('distributions', null)->assertJsonPath('accepted_responses_count', 2);
        $this->getJson("/api/v1/assessments/$id/responses")->assertStatus(423);
        $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(423);

        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $this->getJson("/api/v1/assessments/$id/analytics")->assertJsonPath('suppressed', false)->assertJsonPath('withheld', null)
            ->assertJsonPath("distributions.$question.4", 2);
        $this->getJson("/api/v1/assessments/$id/responses")->assertOk();
    }

    public function test_a_small_group_stays_withheld_after_closing(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published();
        $this->submit($slug, $question)->assertCreated();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $this->getJson("/api/v1/assessments/$id/analytics")->assertJsonPath('suppressed', true)->assertJsonPath('withheld', 'small_group');
        $this->getJson("/api/v1/assessments/$id/responses")->assertStatus(423);
    }

    public function test_an_end_date_in_the_past_releases_results(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published(configuration: ['min_group_size' => 1]);
        $version = DB::table('assessments')->where('id', $id)->value('version');
        $this->patchJson("/api/v1/assessments/$id", ['version' => $version, 'ends_at' => now()->addHour()->toIso8601String()])->assertOk();
        $this->submit($slug, $question)->assertCreated();
        $this->getJson("/api/v1/assessments/$id/analytics")->assertJsonPath('suppressed', true);

        $this->travel(2)->hours();

        $this->getJson("/api/v1/assessments/$id/analytics")->assertJsonPath('suppressed', false);
    }

    public function test_a_live_session_shows_answers_only_once_it_is_closed(): void
    {
        Queue::fake();
        $this->creator();
        [$id, $slug, $question] = $this->published(configuration: ['min_group_size' => 1], execution: 'live');
        $session = (string) Str::uuid();
        DB::table('live_sessions')->insert(['id' => $session, 'assessment_id' => $id, 'title' => 'Talk', 'code' => 'ABC234',
            'status' => 'active', 'created_at' => now(), 'updated_at' => now()]);
        $this->postJson('/api/v1/public/live/ABC234/submit', ['answers' => [$question => 4]], ['Idempotency-Key' => (string) Str::uuid()])
            ->assertCreated();

        $this->getJson("/api/v1/sessions/$session/state")->assertJsonPath('results.suppressed', true)
            ->assertJsonPath('results.accepted_responses_count', 1);
        DB::table('live_sessions')->where('id', $session)->update(['status' => 'closed']);
        $this->getJson("/api/v1/sessions/$session/state")->assertJsonPath('results.suppressed', false);
    }

    public function test_uploading_to_an_invited_assessment_needs_the_token(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->published('anonymous_visible_membership', type: 'file_attachment');
        $code = $this->invite($id, 'student-a');
        $url = "/api/v1/public/assessments/$slug";

        $this->upload($slug)->assertStatus(401);
        $token = $this->postJson("$url/verify", ['credential_code' => $code])->json('submission_token');
        $this->upload($slug, str_repeat('a', 64))->assertStatus(401);
        $attachment = $this->upload($slug, $token)->assertCreated()->json('attachment_id');
        // Uploading does not use the token up.
        $this->submit($slug, $question, $token, [$attachment])->assertCreated();
    }

    public function test_the_name_of_an_uploaded_file_is_not_kept(): void
    {
        Storage::fake('local');
        $this->creator();
        [, $slug] = $this->published(type: 'file_attachment');

        $response = $this->upload($slug)->assertCreated();

        $this->assertStringNotContainsString('jane-doe', $response->getContent());
        $this->assertMatchesRegularExpression('/^file-[a-z0-9]{8}\.pdf$/', DB::table('response_attachments')->value('original_filename'));
    }

    public function test_uploads_stop_at_the_assessment_quota(): void
    {
        Storage::fake('local');
        config(['voxera.attachment_quota_bytes' => 30]);
        $this->creator();
        [, $slug] = $this->published(type: 'file_attachment');

        $this->upload($slug)->assertCreated();
        $this->upload($slug)->assertStatus(409);
        $this->assertCount(1, Storage::disk('local')->files('attachments'));
    }

    public function test_files_without_a_record_are_removed(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('attachments/'.Str::uuid(), 'left behind');

        $this->artisan('voxera:maintain')->assertSuccessful();
        $this->assertCount(1, Storage::disk('local')->files('attachments'), 'A file that may still be uploading is kept.');

        $this->travel(2)->days();
        $this->artisan('voxera:maintain')->assertSuccessful();
        $this->assertCount(0, Storage::disk('local')->files('attachments'));
    }

    public function test_the_terms_of_taking_part_are_fixed_once_answers_exist(): void
    {
        $this->creator();
        $ends = now()->addDays(3)->startOfMinute();
        [$id, $slug, $question] = $this->published(configuration: ['retention_days' => 30]);
        $patch = fn (array $changes) => $this->patchJson("/api/v1/assessments/$id",
            ['version' => DB::table('assessments')->where('id', $id)->value('version')] + $changes);
        $patch(['ends_at' => $ends->toIso8601String()])->assertOk();
        $patch(['configuration' => ['consent_notice' => 'Changed before any answer']])->assertOk();
        $this->submit($slug, $question)->assertCreated();

        $patch(['configuration' => ['consent_notice' => 'Something else']])->assertStatus(409);
        $patch(['configuration' => ['scoring_enabled' => true]])->assertStatus(409);
        $patch(['configuration' => ['retention_days' => 3650]])->assertStatus(409);
        $patch(['ends_at' => $ends->copy()->subDay()->toIso8601String()])->assertStatus(409);
        $patch(['starts_at' => now()->addDay()->toIso8601String()])->assertStatus(409);
        // Saving unchanged settings and extending the deadline still work.
        $patch(['title' => 'New title', 'ends_at' => $ends->toIso8601String(),
            'configuration' => ['consent_notice' => 'Changed before any answer', 'scoring_enabled' => false, 'retention_days' => 30]])->assertOk();
        $patch(['ends_at' => $ends->copy()->addDay()->toIso8601String()])->assertOk();
    }

    public function test_a_closed_assessment_cannot_be_reopened_after_release(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published(configuration: ['min_group_size' => 1]);
        $this->submit($slug, $question)->assertCreated();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();
        $version = DB::table('assessments')->where('id', $id)->value('version');

        $this->patchJson("/api/v1/assessments/$id", ['version' => $version, 'ends_at' => now()->addDay()->toIso8601String()])
            ->assertStatus(409);
    }

    private function upload(string $slug, ?string $token = null): TestResponse
    {
        $this->flushHeaders();

        return $this->post("/api/v1/public/assessments/$slug/attachments",
            ['file' => UploadedFile::fake()->createWithContent('jane-doe.pdf', "%PDF-1.4\nTest\n%%EOF")],
            ['Accept' => 'application/json'] + ($token ? ['Authorization' => 'Bearer '.$token] : []));
    }
}
