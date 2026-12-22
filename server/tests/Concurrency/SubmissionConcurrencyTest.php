<?php

namespace Tests\Concurrency;

use App\Models\User;
use App\Modules\Assessments\Models\Assessment;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\Process\Process;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

/**
 * Needs PostgreSQL: SQLite ignores FOR UPDATE. Data is committed so that
 * the child processes can see it, so there is no RefreshDatabase here.
 */
class SubmissionConcurrencyTest extends TestCase
{
    use BuildsAssessments;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() !== 'pgsql') {
            $this->markTestSkipped('Concurrency tests need PostgreSQL.');
        }

        Artisan::call('migrate:fresh');
    }

    public function test_capacity_is_never_exceeded(): void
    {
        [$id, $slug, $question] = $this->publishedAssessment(['response_capacity' => 1]);

        $results = $this->race($id, array_map(fn () => $this->submission($slug, $question, (string) Str::uuid()), range(1, 4)));

        $this->assertStatuses([201, 409, 409, 409], $results);
        $this->assertSame(1, DB::table('encrypted_responses')->where('assessment_id', $id)->count());
        $this->assertSame(1, Assessment::findOrFail($id)->accepted_responses_count);
    }

    public function test_an_idempotent_retry_stores_one_response(): void
    {
        [$id, $slug, $question] = $this->publishedAssessment();
        $key = (string) Str::uuid();

        $results = $this->race($id, array_map(fn () => $this->submission($slug, $question, $key), range(1, 3)));

        $this->assertStatuses([200, 200, 201], $results);
        $this->assertCount(1, array_unique(array_column(array_column($results, 'body'), 'reference_code')));
        $this->assertSame(1, DB::table('encrypted_responses')->where('assessment_id', $id)->count());
    }

    public function test_verifying_one_code_many_times_leaves_one_token(): void
    {
        [$id, $slug] = $this->publishedAssessment();
        $code = $this->invitationCode($id);
        $verify = ['uri' => "/api/v1/public/assessments/$slug/verify", 'headers' => [], 'body' => ['credential_code' => $code]];

        $results = $this->race($id, array_fill(0, 4, $verify));

        $this->assertStatuses([200, 200, 200, 200], $results);
        $this->assertSame(1, DB::table('unlinked_submission_tokens')->where('assessment_id', $id)->count());
    }

    public function test_one_token_submits_once(): void
    {
        [$id, $slug, $question] = $this->publishedAssessment();
        $token = $this->postJson("/api/v1/public/assessments/$slug/verify", ['credential_code' => $this->invitationCode($id)])
            ->assertOk()->json('submission_token');

        $results = $this->race($id, array_map(function () use ($slug, $question, $token) {
            $request = $this->submission($slug, $question, (string) Str::uuid());
            $request['headers']['Authorization'] = 'Bearer '.$token;

            return $request;
        }, range(1, 4)));

        $this->assertStatuses([201, 409, 409, 409], $results);
        $this->assertSame(1, DB::table('encrypted_responses')->where('assessment_id', $id)->count());
    }

    private function invitationCode(string $assessment): string
    {
        return $this->postJson("/api/v1/assessments/$assessment/invitations", ['count' => 1])
            ->assertCreated()->json('invitations.0.credential_code');
    }

    /** @return array{string, string, string} assessment id, slug, question id */
    private function publishedAssessment(array $configuration = []): array
    {
        Sanctum::actingAs(User::factory()->create(['email_verified_at' => now()]));
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Race', 'participation_mode' => 'fully_anonymous'])
            ->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1,
            'configuration' => $configuration + $this->about()])->assertOk();
        $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [
            ['title' => 'Section', 'questions' => [['title' => 'Rating', 'question_type' => 'rating_scale', 'required' => true]]],
        ]])->assertOk();
        $slug = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug');

        return [$id, $slug, DB::table('assessment_questions')->where('assessment_id', $id)->value('id')];
    }

    private function submission(string $slug, string $question, string $key): array
    {
        return ['uri' => "/api/v1/public/assessments/$slug/submit",
            'headers' => ['Idempotency-Key' => $key], 'body' => ['answers' => [$question => 4]]];
    }

    /**
     * Holds the assessment row lock until every request is waiting on it,
     * so that all of them really do overlap.
     *
     * @return list<array{status: int, body: array}>
     */
    private function race(string $assessmentId, array $requests): array
    {
        $processes = DB::transaction(function () use ($assessmentId, $requests) {
            Assessment::whereKey($assessmentId)->lockForUpdate()->firstOrFail();

            $processes = array_map(function (array $request) {
                $process = new Process([PHP_BINARY, __DIR__.'/request.php', base64_encode(json_encode($request))]);
                $process->setTimeout(60);
                $process->start();

                return $process;
            }, $requests);

            $deadline = microtime(true) + 45;
            do {
                usleep(100_000);
                // Activity statistics are cached per transaction until cleared.
                DB::select('select pg_stat_clear_snapshot()');
                $waiting = DB::selectOne("select count(*) as n from pg_stat_activity
                    where datname = current_database() and wait_event_type = 'Lock'")->n;
                foreach ($processes as $process) {
                    $this->assertTrue($process->isRunning(), 'A request finished early: '.$process->getOutput().$process->getErrorOutput());
                }
            } while ($waiting < count($processes) && microtime(true) < $deadline);
            $this->assertSame(count($processes), (int) $waiting, 'Not every request reached the lock.');

            return $processes;
        });

        return array_map(function (Process $process) {
            $process->wait();
            $result = json_decode($process->getOutput(), true);
            $this->assertIsArray($result, $process->getOutput().$process->getErrorOutput());

            return $result;
        }, $processes);
    }

    private function assertStatuses(array $expected, array $results): void
    {
        $statuses = array_column($results, 'status');
        sort($statuses);

        $this->assertSame($expected, $statuses, json_encode($results));
    }
}
