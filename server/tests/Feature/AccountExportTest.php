<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AccountExportTest extends TestCase
{
    use RefreshDatabase;

    private User $creator;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake(config('voxera.disk'));
        $this->seed(DemoDataSeeder::class);
        $this->creator = User::where('email', 'creator@demo.voxera.test')->firstOrFail();
    }

    public function test_the_account_holder_downloads_what_the_account_holds_as_a_file(): void
    {
        $response = $this->actingAs($this->creator, 'sanctum')->get('/api/v1/settings/export')->assertOk();

        $this->assertMatchesRegularExpression('/attachment; filename="?voxera-account-\d{4}-\d{2}-\d{2}\.json/', $response->headers->get('Content-Disposition'));
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        $data = json_decode($response->getContent(), true, flags: JSON_THROW_ON_ERROR);

        $this->assertSame('creator@demo.voxera.test', $data['account']['email']);
        $this->assertCount(DB::table('assessments')->where('creator_id', $this->creator->id)->count(), $data['assessments']);
        $draft = collect($data['assessments'])->firstWhere('slug', 'demo-draft');
        $this->assertContains('student-01@demo.voxera.test', array_column($draft['members'], 'participant_identifier'));
        $this->assertNotEmpty($draft['sections'][0]['questions']);
        foreach (['organizations', 'templates', 'question_bank', 'events', 'frameworks', 'activity', 'reports'] as $part) {
            $this->assertNotEmpty($data[$part], $part);
        }
    }

    public function test_every_value_comes_from_a_column_that_exists(): void
    {
        $data = $this->actingAs($this->creator, 'sanctum')->get('/api/v1/settings/export')->assertOk()->json();

        // SQLite answers a column that does not exist with its name as text, where PostgreSQL fails.
        $missing = [];
        array_walk_recursive($data, function ($value, $key) use (&$missing) {
            if ($value === trim((string) $key, '"')) {
                $missing[$key] = true;
            }
        });
        $this->assertSame([], array_keys($missing));
    }

    public function test_the_file_holds_no_answers_and_no_secrets(): void
    {
        $body = $this->actingAs($this->creator, 'sanctum')->get('/api/v1/settings/export')->assertOk()->getContent();

        // Written answers belong to the people who gave them; results leave only under the release rules.
        $this->assertStringNotContainsString('Fewer slides and more practice.', $body);
        $this->assertStringNotContainsString($this->creator->password, $body);
        foreach (['payload_json', 'credential_hash', 'token_hash', '"password"', 'remember_token', 'storage_key', 'encrypted_private_key_blob'] as $secret) {
            $this->assertStringNotContainsString($secret, $body);
        }
    }

    public function test_a_member_tracked_record_carries_no_times(): void
    {
        $data = $this->actingAs($this->creator, 'sanctum')->get('/api/v1/settings/export')->json();
        $draft = collect($data['assessments'])->firstWhere('slug', 'demo-draft');

        $this->assertSame(['participant_identifier', 'display_label', 'status'], array_keys($draft['members'][0]));
        // The assessment's last change moves when answers arrive, so it stays out too.
        $this->assertArrayNotHasKey('updated_at', $draft);
    }

    public function test_another_account_sees_none_of_it_and_a_guest_nothing(): void
    {
        $this->get('/api/v1/settings/export', ['Accept' => 'application/json'])->assertUnauthorized();

        $other = User::where('email', 'colleague@demo.voxera.test')->firstOrFail();
        $data = $this->actingAs($other, 'sanctum')->get('/api/v1/settings/export')->assertOk()->json();

        $this->assertSame('colleague@demo.voxera.test', $data['account']['email']);
        $this->assertSame([], $data['assessments']);
    }
}
