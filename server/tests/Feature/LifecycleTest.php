<?php

namespace Tests\Feature;

use App\Jobs\GenerateAssessmentReport;
use App\Models\User;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class LifecycleTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    public function test_template_and_question_lists_return_their_rows(): void
    {
        $this->creator();
        $this->postJson('/api/v1/templates', ['title' => 'Reusable'])->assertCreated();
        $this->postJson('/api/v1/questions', ['title' => 'Useful?', 'question_type' => 'short_answer'])->assertCreated();

        $this->getJson('/api/v1/templates')->assertOk()->assertJsonPath('data.0.title', 'Reusable')
            ->assertJsonPath('data.0.latest_version', 'v1.0')->assertJsonStructure(['data' => [['id']]]);
        $this->getJson('/api/v1/questions')->assertOk()->assertJsonPath('data.0.title', 'Useful?')
            ->assertJsonPath('data.0.usage_count', 0)->assertJsonStructure(['data' => [['id', 'question_type']]]);
    }

    public function test_visibility_rules_can_be_saved_and_saved_again(): void
    {
        $this->creator();
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Rules', 'participation_mode' => 'fully_anonymous'])->json('id');
        $sections = [['title' => 'Section', 'questions' => [
            ['id' => 'first', 'title' => 'Attend?', 'question_type' => 'true_false'],
            ['id' => 'second', 'title' => 'Why?', 'question_type' => 'short_answer',
                'visibility_rule' => ['question_id' => 'first', 'operator' => 'equals', 'value' => true]],
        ]]];

        $saved = $this->putJson("/api/v1/assessments/$id/sections", ['version' => 1, 'sections' => $sections])->assertOk();
        $first = $saved->json('sections.0.questions.0.id');
        $saved->assertJsonPath('sections.0.questions.1.visibility_rule.question_id', $first);

        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => $saved->json('sections')])->assertOk()
            ->assertJsonPath('sections.0.questions.1.visibility_rule.value', true);
    }

    public function test_verifying_a_code_does_not_use_it_up(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published('anonymous_visible_membership');
        $code = $this->invite($id, 'student-a');
        $url = "/api/v1/public/assessments/$slug";

        $first = $this->postJson("$url/verify", ['credential_code' => $code])->assertOk()->json('submission_token');
        $this->getJson("/api/v1/assessments/$id/memberships")->assertJsonPath('data.0.status', 'pending');
        $second = $this->postJson("$url/verify", ['credential_code' => $code])->assertOk()->json('submission_token');

        $this->submit($slug, $question, $first)->assertStatus(409);
        $this->submit($slug, $question, $second)->assertCreated();
        $this->getJson("/api/v1/assessments/$id/memberships")->assertJsonPath('data.0.status', 'submitted');
        $this->postJson("$url/verify", ['credential_code' => $code])->assertStatus(409);
        $this->assertSame(0, DB::table('unlinked_submission_tokens')->count());
        foreach (['invitation_credentials' => 'redeemed_at', 'assessment_memberships' => 'submitted_bucket_at',
            'unlinked_submission_tokens' => 'consumed_at'] as $table => $column) {
            $this->assertFalse(Schema::hasColumn($table, $column), "$table.$column still records when someone took part.");
        }
    }

    public function test_a_creator_can_reissue_a_code_until_the_member_submits(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published('anonymous_visible_membership');
        $old = $this->invite($id, 'student-a');
        $url = "/api/v1/public/assessments/$slug";
        $oldToken = $this->postJson("$url/verify", ['credential_code' => $old])->json('submission_token');
        $member = DB::table('assessment_memberships')->value('id');

        $new = $this->postJson("/api/v1/assessments/$id/memberships/$member/reissue")->assertCreated()
            ->json('invitations.0.credential_code');
        $this->postJson("$url/verify", ['credential_code' => $old])->assertStatus(410);
        $this->submit($slug, $question, $oldToken)->assertStatus(409);
        $token = $this->postJson("$url/verify", ['credential_code' => $new])->assertOk()->json('submission_token');
        $this->submit($slug, $question, $token)->assertCreated();
        $this->postJson("/api/v1/assessments/$id/memberships/$member/reissue")->assertStatus(409);
    }

    public function test_revoking_a_code_refuses_its_open_token(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published();
        $issued = $this->postJson("/api/v1/assessments/$id/invitations", ['count' => 1])->assertCreated()->json('invitations.0');
        $token = $this->postJson("/api/v1/public/assessments/$slug/verify", ['credential_code' => $issued['credential_code']])
            ->json('submission_token');

        $this->deleteJson("/api/v1/assessments/$id/invitations", ['credential_id' => $issued['credential_id']])->assertNoContent();

        $this->submit($slug, $question, $token)->assertStatus(409);
    }

    public function test_retention_still_applies_to_a_deleted_assessment(): void
    {
        $this->creator();
        [$id, $slug, $question] = $this->published(configuration: ['retention_days' => 1]);
        $this->submit($slug, $question)->assertCreated();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();
        $this->deleteJson("/api/v1/assessments/$id", ['confirm_title' => 'Survey'])->assertNoContent();

        $this->travel(5)->days();
        $this->artisan('voxera:maintain')->assertSuccessful();

        $this->assertSame(0, DB::table('encrypted_responses')->where('assessment_id', $id)->count());
    }

    public function test_a_deleted_assessment_and_its_files_are_removed_after_30_days(): void
    {
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->published();
        $this->submit($slug, $question)->assertCreated();
        Storage::disk('local')->put('attachments/kept', 'bytes');
        DB::table('response_attachments')->insert(['id' => (string) Str::uuid(), 'assessment_id' => $id,
            'storage_key' => 'attachments/kept', 'original_filename' => 'a.pdf', 'mime_type' => 'application/pdf',
            'size_bytes' => 5, 'sha256' => hash('sha256', 'bytes'), 'exif_stripped' => false, 'created_at' => now()]);
        $this->deleteJson("/api/v1/assessments/$id", ['confirm_title' => 'Survey'])->assertNoContent();

        $this->travel(29)->days();
        $this->artisan('voxera:maintain')->assertSuccessful();
        $this->assertDatabaseHas('assessments', ['id' => $id]);

        $this->travel(2)->days();
        $this->artisan('voxera:maintain')->assertSuccessful();
        $this->assertDatabaseMissing('assessments', ['id' => $id]);
        $this->assertDatabaseMissing('encrypted_responses', ['assessment_id' => $id]);
        Storage::disk('local')->assertMissing('attachments/kept');
    }

    public function test_an_export_overtaken_by_a_purge_is_not_published(): void
    {
        Queue::fake();
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $question] = $this->published(configuration: ['min_group_size' => 1]);
        $this->submit($slug, $question)->assertCreated();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();
        $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(202)->json('report_id');
        $purged = false;
        DB::listen(function ($query) use (&$purged, $id) {
            if (! $purged && str_contains($query->sql, 'from "encrypted_responses"')) {
                $purged = true;
                DB::table('assessments')->where('id', $id)->update(['accepted_responses_count' => 0]);
            }
        });

        (new GenerateAssessmentReport($report))->handle(app(ResultPrivacy::class));

        $this->assertTrue($purged);
        $this->assertDatabaseHas('reports', ['id' => $report, 'status' => 'expired', 'storage_key' => null]);
        $this->assertSame([], Storage::disk('local')->files('reports'));
    }

    public function test_deleting_an_account_stops_its_surveys(): void
    {
        $user = $this->creator();
        [$id, $slug, $question] = $this->published();

        $this->deleteJson('/api/v1/settings/profile', ['current_password' => 'password'])->assertNoContent();

        $this->submit($slug, $question)->assertNotFound();
        $this->assertDatabaseHas('assessments', ['id' => $id, 'status' => 'closed']);
        $this->assertNotNull(DB::table('assessments')->where('id', $id)->value('deleted_at'));
        $this->assertNotNull(DB::table('users')->where('id', $user->id)->value('deleted_at'));
    }

    public function test_suspending_a_creator_closes_their_surveys_and_live_sessions(): void
    {
        Queue::fake();
        $creator = $this->creator();
        [$id, $slug, $question] = $this->published();
        [$liveId] = $this->published(execution: 'live');
        $session = (string) Str::uuid();
        DB::table('live_sessions')->insert(['id' => $session, 'assessment_id' => $liveId, 'title' => 'Talk', 'code' => 'ABC234',
            'status' => 'active', 'created_at' => now(), 'updated_at' => now()]);
        $admin = User::factory()->create(['email_verified_at' => now()]);
        $admin->forceFill(['role' => 'platform_admin'])->save();
        Sanctum::actingAs($admin);

        $this->patchJson("/api/v1/admin/users/{$creator->id}", ['status' => 'suspended', 'reason' => 'Safety test reason'])->assertOk();

        $this->submit($slug, $question)->assertStatus(409);
        $this->assertDatabaseHas('assessments', ['id' => $id, 'status' => 'closed']);
        $this->assertDatabaseHas('live_sessions', ['id' => $session, 'status' => 'closed']);
    }

    public function test_identified_mode_is_refused(): void
    {
        $this->creator();
        $this->postJson('/api/v1/assessments', ['title' => 'Named', 'participation_mode' => 'identified'])
            ->assertUnprocessable();
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => 'fully_anonymous'])->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'participation_mode' => 'identified'])->assertUnprocessable();
    }

    public function test_an_email_differing_only_in_case_is_reported_as_taken(): void
    {
        User::factory()->create(['email' => 'taken@example.test']);
        $this->creator();

        $this->patchJson('/api/v1/settings/profile', ['name' => 'Me', 'email' => 'Taken@Example.test', 'current_password' => 'password'])
            ->assertUnprocessable()->assertJsonValidationErrorFor('email');
    }
}
