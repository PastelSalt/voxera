<?php

namespace Tests\Feature;

use App\Jobs\BroadcastLiveSnapshot;
use App\Jobs\DeliverSubmissionReceipt;
use App\Jobs\GenerateAssessmentReport;
use App\Jobs\SendAccountMail;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class PerformanceAndFilesTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    public function test_every_foreign_key_has_an_index(): void
    {
        $missing = [];
        foreach (Schema::getTableListing(schemaQualified: false) as $table) {
            $indexed = array_map(fn ($index) => $index['columns'][0], Schema::getIndexes($table));
            foreach (Schema::getForeignKeys($table) as $key) {
                if (! in_array($key['columns'][0], $indexed, true)) {
                    $missing[] = $table.'.'.$key['columns'][0];
                }
            }
        }

        $this->assertSame([], $missing);
    }

    public function test_searches_ignore_letter_case(): void
    {
        $this->creator();
        [$id] = $this->published('anonymous_visible_membership');
        DB::table('assessments')->where('id', $id)->update(['title' => 'Orientation Feedback']);
        $this->invite($id, 'Student-ABC');

        $this->getJson('/api/v1/assessments?q=oRIENTATION')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/v1/assessments/$id/memberships?q=student-abc")->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_analytics_stay_quick_for_ten_thousand_responses(): void
    {
        $this->creator();
        [$id, , $question] = $this->published(type: 'rating_scale', configuration: ['scoring_enabled' => true]);
        $rows = [];
        for ($i = 0; $i < 10000; $i++) {
            $rows[] = ['id' => (string) Str::uuid(), 'assessment_id' => $id, 'is_encrypted' => false,
                'payload_json' => json_encode([$question => 1 + $i % 5]), 'score_total' => 25 * ($i % 5), 'submitted_at' => now()->startOfDay()];
        }
        foreach (array_chunk($rows, 500) as $chunk) {
            DB::table('encrypted_responses')->insert($chunk);
        }
        DB::table('assessments')->where('id', $id)->update(['accepted_responses_count' => 10000, 'status' => 'closed', 'closed_at' => now()]);
        $assessment = fn () => Assessment::findOrFail($id);
        $first = app(ResultPrivacy::class)->summary($assessment());
        $this->assertSame(2000, $first['distributions'][$question]['5']);

        DB::enableQueryLog();
        $started = microtime(true);
        $second = app(ResultPrivacy::class)->summary($assessment());
        $seconds = microtime(true) - $started;

        $this->assertSame($first, $second);
        $this->assertLessThan(1, $seconds);
        $this->assertEmpty(array_filter(DB::getQueryLog(), fn ($query) => str_contains($query['query'], 'encrypted_responses')));
    }

    public function test_files_use_the_configured_disk_from_upload_to_removal(): void
    {
        config(['voxera.disk' => 's3']);
        $this->prepareS3();
        $this->creator();
        [$id, $slug, $question] = $this->published(type: 'file_attachment', configuration: ['min_group_size' => 1]);
        $upload = $this->post("/api/v1/public/assessments/$slug/attachments",
            ['file' => UploadedFile::fake()->image('photo.jpg', 40, 20)], ['Accept' => 'application/json'])->assertCreated()->json('attachment_id');
        $path = DB::table('response_attachments')->where('id', $upload)->value('storage_key');
        Storage::disk('s3')->assertExists($path);
        $this->postJson("/api/v1/public/assessments/$slug/submit", ['answers' => [$question => [$upload]]], ['Idempotency-Key' => (string) Str::uuid()])->assertCreated();
        $this->postJson("/api/v1/assessments/$id/close")->assertOk();

        $this->get("/api/v1/assessments/$id/attachments/$upload")->assertOk();
        $report = $this->postJson("/api/v1/assessments/$id/exports", ['format' => 'csv'])->assertStatus(202)->json('report_id');
        $reportPath = DB::table('reports')->where('id', $report)->value('storage_key');
        Storage::disk('s3')->assertExists($reportPath);
        $this->get("/api/v1/reports/$report/download")->assertOk();

        $this->travel(20)->minutes();
        $this->artisan('voxera:maintain')->assertSuccessful();
        Storage::disk('s3')->assertMissing($reportPath);
        DB::table('assessments')->where('id', $id)->update(['deleted_at' => now()->subDays(31)]);
        $this->artisan('voxera:maintain')->assertSuccessful();
        Storage::disk('s3')->assertMissing($path);
    }

    public function test_a_png_keeps_its_transparency(): void
    {
        $image = imagecreatetruecolor(4, 4);
        imagealphablending($image, false);
        imagesavealpha($image, true);
        imagefill($image, 0, 0, imagecolorallocatealpha($image, 0, 0, 0, 127));

        $stored = $this->storedImage('mark.png', fn () => imagepng($image));

        $this->assertSame(127, imagecolorsforindex($stored, imagecolorat($stored, 0, 0))['alpha']);
    }

    public function test_a_photo_keeps_its_orientation_without_its_metadata(): void
    {
        ob_start();
        imagejpeg(imagecreatetruecolor(40, 20));
        $jpeg = ob_get_clean();
        // A phone held upright stores the picture sideways and says so in EXIF (orientation 6).
        $tiff = "II*\0".pack('V', 8).pack('v', 1).pack('vvVV', 0x0112, 3, 1, 6).pack('V', 0);
        $exif = "Exif\0\0".$tiff;
        $jpeg = substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($exif) + 2).$exif.substr($jpeg, 2);

        $bytes = $this->storedBytes('photo.jpg', $jpeg);
        $stored = imagecreatefromstring($bytes);

        $this->assertSame([20, 40], [imagesx($stored), imagesy($stored)]);
        $this->assertStringNotContainsString('Exif', $bytes);
    }

    public function test_one_upload_size_limit_applies(): void
    {
        Storage::fake('local');
        config(['voxera.attachment_max_bytes' => 2048]);
        $this->creator();
        [, $slug] = $this->published(type: 'file_attachment');

        $this->post("/api/v1/public/assessments/$slug/attachments",
            ['file' => UploadedFile::fake()->createWithContent('big.pdf', '%PDF-1.4'.str_repeat(' ', 4096))],
            ['Accept' => 'application/json'])->assertUnprocessable();
    }

    public function test_a_failing_job_is_retried_and_then_kept_for_the_operator(): void
    {
        config(['queue.default' => 'database', 'mail.default' => 'smtp', 'mail.mailers.smtp.host' => '127.0.0.1', 'mail.mailers.smtp.port' => 1]);
        $record = (string) Str::uuid();
        $this->creator();
        [$id] = $this->published();
        DB::table('receipt_delivery_records')->insert(['id' => $record, 'assessment_id' => $id, 'status' => 'queued',
            'recipient_email_encrypted' => Crypt::encryptString('person@example.test'),
            'reference_code' => 'ABC123', 'purge_after' => now()->addDay(), 'created_at' => now()]);
        DeliverSubmissionReceipt::dispatch($record);
        $tries = (new DeliverSubmissionReceipt($record))->tries;
        $this->assertGreaterThan(1, $tries);

        for ($attempt = 1; $attempt <= $tries; $attempt++) {
            $this->assertDatabaseCount('failed_jobs', 0);
            $this->artisan('queue:work', ['--once' => true, '--sleep' => 0]);
            $this->travel(1)->hours();
        }

        $this->assertDatabaseCount('failed_jobs', 1);
        $this->assertDatabaseCount('jobs', 0);
    }

    public function test_every_queued_job_has_retry_and_time_limits(): void
    {
        foreach ([GenerateAssessmentReport::class, DeliverSubmissionReceipt::class, BroadcastLiveSnapshot::class,
            SendAccountMail::class] as $class) {
            $job = new $class('x', 'y', 'z');
            $this->assertGreaterThan(1, $job->tries, $class);
            $this->assertLessThan(config('queue.connections.database.retry_after'), $job->timeout, $class);
        }
    }

    /** A fake disk by default. Set VOXERA_TEST_S3_ENDPOINT to run against an S3-compatible server. */
    private function prepareS3(): void
    {
        $endpoint = getenv('VOXERA_TEST_S3_ENDPOINT');
        if (! $endpoint) {
            Storage::fake('s3');

            return;
        }
        config(['filesystems.disks.s3' => ['driver' => 's3', 'key' => 'test', 'secret' => 'test', 'region' => 'us-east-1',
            'bucket' => 'voxera-test', 'endpoint' => $endpoint, 'use_path_style_endpoint' => true, 'throw' => true]]);
        Storage::forgetDisk('s3');
        Storage::disk('s3')->getClient()->createBucket(['Bucket' => 'voxera-test']);
    }

    private function storedImage(string $name, \Closure $draw): \GdImage
    {
        ob_start();
        $draw();

        return imagecreatefromstring($this->storedBytes($name, ob_get_clean()));
    }

    private function storedBytes(string $name, string $bytes): string
    {
        Storage::fake('local');
        $this->creator();
        [, $slug] = $this->published(type: 'file_attachment');
        $id = $this->post("/api/v1/public/assessments/$slug/attachments",
            ['file' => UploadedFile::fake()->createWithContent($name, $bytes)], ['Accept' => 'application/json'])->assertCreated()->json('attachment_id');

        return Storage::disk('local')->get(DB::table('response_attachments')->where('id', $id)->value('storage_key'));
    }
}
