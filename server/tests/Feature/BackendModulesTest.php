<?php

namespace Tests\Feature;

use App\Jobs\DeliverSubmissionReceipt;
use App\Jobs\GenerateAssessmentReport;
use App\Models\User;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class BackendModulesTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    private function creator(): User
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        Sanctum::actingAs($user);

        return $user;
    }

    private function assessment(string $mode = 'fully_anonymous', string $execution = 'structured'): array
    {
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Survey', 'participation_mode' => $mode, 'execution_mode' => $execution])
            ->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => $this->about()])->assertOk();
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [
            ['title' => 'Section', 'questions' => [['title' => 'Rating', 'question_type' => 'rating_scale', 'required' => true]]],
        ]])->assertOk();

        return [$id, $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug'),
            DB::table('assessment_questions')->where('assessment_id', $id)->value('id')];
    }

    public function test_private_results_and_exports(): void
    {
        Queue::fake();
        Storage::fake('local');
        $this->creator();
        [$id, $slug, $q] = $this->assessment();
        $this->postJson("/api/v1/public/assessments/$slug/submit", ['answers' => [$q => 9]], ['Idempotency-Key' => (string) Str::uuid()])
            ->assertUnprocessable();
        $this->postJson("/api/v1/public/assessments/$slug/submit", ['answers' => [$q => 4]], ['Idempotency-Key' => (string) Str::uuid()])
            ->assertCreated();
        $this->getJson("/api/v1/assessments/$id/analytics")->assertOk()->assertJsonPath('suppressed', true)->assertJsonPath('distributions', null);
        $this->getJson("/api/v1/assessments/$id/responses")->assertStatus(423);
        $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(423);
        for ($i = 0; $i < 4; $i++) {
            $this->postJson("/api/v1/public/assessments/$slug/submit", ['answers' => [$q => 3]], ['Idempotency-Key' => (string) Str::uuid()])->assertCreated();
        }
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();
        $this->getJson("/api/v1/assessments/$id/analytics")->assertOk()->assertJsonPath('suppressed', false);
        $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(202)->json('report_id');
        Queue::assertPushed(GenerateAssessmentReport::class);
        (new GenerateAssessmentReport($report))->handle(app(ResultPrivacy::class));
        $this->get("/api/v1/reports/$report/download")->assertOk();
    }

    public function test_template_lineage_and_ownership(): void
    {
        $this->creator();
        $snapshot = ['schema_version' => 1, 'sections' => [['title' => 'Section', 'questions' => [
            ['id' => 'q1', 'title' => 'Choice', 'question_type' => 'multiple_choice', 'config_json' => ['options' => ['A', 'B']]],
        ]]]];
        $template = $this->postJson('/api/v1/templates', ['title' => 'Reusable', 'snapshot_json' => $snapshot])->assertCreated()->json();
        $this->postJson('/api/v1/templates/'.$template['id'].'/versions', ['version_bump' => 'minor', 'change_summary' => 'Update', 'snapshot_json' => $snapshot])
            ->assertCreated()->assertJsonPath('version', 'v1.1');
        $this->postJson('/api/v1/assessments', ['title' => 'Run', 'participation_mode' => 'fully_anonymous', 'template_version_id' => $template['version_id']])
            ->assertCreated();
        $other = User::factory()->create(['email_verified_at' => now()]);
        Sanctum::actingAs($other);
        $this->getJson('/api/v1/templates/'.$template['id'])->assertForbidden();
        $this->getJson('/api/v1/admin/overview')->assertForbidden();
    }

    public function test_live_and_governance_guards(): void
    {
        Queue::fake();
        $this->creator();
        [$id, $slug, $q] = $this->assessment('fully_anonymous', 'live');
        $event = $this->postJson('/api/v1/events', ['title' => 'Conference'])->assertCreated()->json('id');
        $session = $this->postJson("/api/v1/events/$event/sessions", ['assessment_id' => $id, 'title' => 'Talk'])
            ->assertCreated()->json();
        $this->getJson('/api/v1/public/live/'.$session['code'])->assertStatus(409);
        $this->postJson('/api/v1/sessions/'.$session['id'].'/activate')->assertOk();
        $this->postJson('/api/broadcasting/auth', ['socket_id' => '123.456', 'channel_name' => 'private-live-session.'.$session['id']])
            ->assertOk()->assertJsonStructure(['auth']);
        $this->getJson('/api/v1/public/live/'.$session['code'])->assertOk();
        $this->postJson("/api/v1/public/assessments/$slug/submit", ['answers' => [$q => 3]], ['Idempotency-Key' => (string) Str::uuid()])->assertStatus(409);
        $this->postJson('/api/v1/sessions/'.$session['id'].'/close')->assertOk();
        $org = $this->postJson('/api/v1/organizations', ['name' => 'Org'])->assertCreated()->json('id');
        $member = DB::table('organization_members')->where('organization_id', $org)->value('id');
        $this->patchJson("/api/v1/organizations/$org/members", ['member_id' => $member, 'org_role' => 'viewer'])->assertStatus(409);
        $this->artisan('voxera:maintain')->assertSuccessful();
    }

    public function test_encryption_gate_and_receipt_dispatch(): void
    {
        Queue::fake();
        $this->creator();
        $key = random_bytes(32);
        $this->postJson('/api/v1/settings/keys', ['public_key_b64' => base64_encode($key), 'fingerprint' => hash('sha256', $key),
            'current_password' => 'password'])->assertCreated();
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Encrypted', 'participation_mode' => 'fully_anonymous'])->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => ['e2ee_enabled' => true] + $this->about()])->assertOk();
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [
            ['title' => 'Section', 'questions' => [['title' => 'Feedback', 'question_type' => 'short_answer']]],
        ]])->assertOk();
        $slug = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug');
        $url = "/api/v1/public/assessments/$slug";
        $this->postJson("$url/submit", ['answers' => ['text']], ['Idempotency-Key' => (string) Str::uuid()])->assertUnprocessable();
        $envelope = ['ciphertext' => base64_encode('ciphertext'), 'iv' => base64_encode(random_bytes(12)),
            'auth_tag' => base64_encode(random_bytes(16)), 'ephemeral_public_key' => base64_encode(random_bytes(32)), 'key_version' => 1];
        $reference = $this->postJson("$url/submit", ['encrypted_payload' => $envelope], ['Idempotency-Key' => (string) Str::uuid()])
            ->assertCreated()->json('reference_code');
        $this->postJson("$url/receipt", ['reference_code' => $reference, 'email' => 'recipient@example.test'])->assertStatus(202);
        Queue::assertPushed(DeliverSubmissionReceipt::class);
        $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertUnprocessable();
        $this->assertDatabaseHas('encrypted_responses', ['assessment_id' => $id, 'is_encrypted' => true, 'respondent_user_id' => null]);
    }

    public function test_report_formats_and_admin_suspension(): void
    {
        Queue::fake();
        Storage::fake('local');
        $this->creator();
        [$id] = $this->assessment();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();
        foreach (['pdf', 'xlsx', 'json_codebook'] as $format) {
            $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => $format])->assertStatus(202)->json('report_id');
            (new GenerateAssessmentReport($report))->handle(app(ResultPrivacy::class));
            $this->get("/api/v1/reports/$report/download")->assertOk();
        }
        $admin = User::factory()->create(['email_verified_at' => now()]);
        $admin->forceFill(['role' => 'platform_admin'])->save();
        Sanctum::actingAs($admin);
        $this->getJson('/api/v1/admin/overview')->assertOk();
        $this->patchJson('/api/v1/admin/users/'.$admin->id, ['status' => 'suspended', 'reason' => 'Safety test reason'])->assertStatus(409);
    }

    public function test_bank_references_and_attachment_validation(): void
    {
        Storage::fake('local');
        $this->creator();
        $bank = $this->postJson('/api/v1/questions', ['title' => 'Upload', 'question_type' => 'file_attachment'])->assertCreated()->json('id');
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Evidence', 'participation_mode' => 'anonymous_visible_membership'])->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => $this->about()])->assertOk();
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [['title' => 'Section',
            'questions' => [['title' => 'Upload', 'question_type' => 'file_attachment', 'source_question_id' => $bank, 'required' => true]]]]])->assertOk();
        $this->deleteJson("/api/v1/questions/$bank")->assertStatus(409);
        $slug = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug');
        $url = "/api/v1/public/assessments/$slug";
        $file = UploadedFile::fake()->createWithContent('document.pdf', "%PDF-1.4\nTest document\n%%EOF");
        $code = $this->postJson("/api/v1/assessments/$id/memberships", ['memberships' => [['participant_identifier' => 'participant']]])
            ->assertCreated()->json('invitations.0.credential_code');
        $token = $this->postJson("$url/verify", ['credential_code' => $code])->assertOk()->json('submission_token');
        $this->postJson("$url/attachments", ['file' => UploadedFile::fake()->createWithContent('fake.jpg', 'not an image')],
            ['Authorization' => 'Bearer '.$token])->assertStatus(415);
        $attachment = $this->postJson("$url/attachments", ['file' => $file], ['Authorization' => 'Bearer '.$token])->assertCreated()->json('attachment_id');
        $question = DB::table('assessment_questions')->where('assessment_id', $id)->value('id');
        $this->postJson("$url/submit", ['answers' => [$question => [$attachment]]],
            ['Idempotency-Key' => (string) Str::uuid(), 'Authorization' => 'Bearer '.$token])->assertCreated();
        $this->crowd($id);
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();
        $this->get("/api/v1/assessments/$id/attachments/$attachment")->assertOk();
    }

    public function test_organization_template_access_is_revocable(): void
    {
        $this->creator();
        $org = $this->postJson('/api/v1/organizations', ['name' => 'Research'])->assertCreated()->json('id');
        $other = User::factory()->create(['email_verified_at' => now()]);
        $member = $this->postJson("/api/v1/organizations/$org/members", ['email' => $other->email, 'org_role' => 'creator'])->assertCreated()->json('id');
        $template = $this->postJson('/api/v1/templates', ['title' => 'Shared', 'scope' => 'organization', 'organization_id' => $org])
            ->assertCreated()->json('id');
        $this->patchJson("/api/v1/organizations/$org/members", ['member_id' => $member, 'status' => 'revoked'])->assertOk();
        Sanctum::actingAs($other);
        $this->getJson("/api/v1/templates/$template")->assertForbidden();
    }
}
