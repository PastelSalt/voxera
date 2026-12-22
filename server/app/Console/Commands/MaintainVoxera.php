<?php

namespace App\Console\Commands;

use App\Jobs\BroadcastLiveSnapshot;
use App\Modules\Assessments\Models\Assessment;
use Carbon\CarbonInterface;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class MaintainVoxera extends Command
{
    protected $signature = 'voxera:maintain';

    protected $description = 'Sync assessment and live timers and remove expired private data';

    public function handle(): int
    {
        $now = now();
        Assessment::where('status', 'scheduled')->where('starts_at', '<=', $now)
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', $now))
            ->update(['status' => 'published', 'updated_at' => $now]);
        Assessment::whereIn('status', ['scheduled', 'published'])->where('ends_at', '<=', $now)
            ->update(['status' => 'closed', 'closed_at' => $now, 'updated_at' => $now]);
        $expired = DB::table('live_sessions')->where('status', 'active')->where('timer_ends_at', '<=', $now)->pluck('id');
        foreach ($expired as $id) {
            $changed = DB::table('live_sessions')->where('id', $id)->where('status', 'active')->where('timer_ends_at', '<=', $now)
                ->update(['status' => 'closed', 'timer_ends_at' => null, 'updated_at' => $now]);
            if ($changed) {
                BroadcastLiveSnapshot::schedule($id);
            }
        }
        DB::table('receipt_delivery_records')->where('purge_after', '<=', $now)->delete();
        DB::table('idempotency_keys')->where('expires_at', '<=', $now)->delete();
        DB::table('unlinked_submission_tokens')->where('expires_at', '<=', $now)->delete();
        DB::table('email_verification_tokens')->where('expires_at', '<=', $now)->delete();
        DB::table('personal_access_tokens')->where('expires_at', '<=', $now)->delete();
        DB::table('reports')->where('expires_at', '<=', $now)->whereNotNull('storage_key')->orderBy('id')->chunk(500, function ($rows) {
            foreach ($rows as $row) {
                if (Storage::disk(config('voxera.disk'))->delete($row->storage_key)) {
                    DB::table('reports')->where('id', $row->id)->update(['storage_key' => null, 'status' => 'expired', 'updated_at' => now()]);
                }
            }
        });
        DB::table('response_attachments')->whereNotNull('expires_at')->where('expires_at', '<=', $now)->orderBy('id')->chunk(500, function ($rows) {
            foreach ($rows as $row) {
                if (Storage::disk(config('voxera.disk'))->delete($row->storage_key)) {
                    DB::table('response_attachments')->where('id', $row->id)->delete();
                }
            }
        });
        DB::table('assessment_configurations')->whereNotNull('retention_days')->orderBy('id')->chunk(500, function ($configs) {
            foreach ($configs as $config) {
                DB::transaction(function () use ($config) {
                    $assessment = Assessment::withTrashed()->whereKey($config->assessment_id)->lockForUpdate()->first();
                    if (! $assessment || $assessment->status !== 'closed' || ! $assessment->closed_at ||
                        $assessment->closed_at->copy()->addDays($config->retention_days)->isFuture()) {
                        return;
                    }
                    $ids = DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->limit(500)->pluck('id');
                    if ($ids->isEmpty()) {
                        return;
                    }
                    DB::table('encrypted_responses')->whereIn('id', $ids)->delete();
                    $assessment->decrement('accepted_responses_count', $ids->count());
                    if (! DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->exists()) {
                        foreach (DB::table('response_attachments')->where('assessment_id', $assessment->id)->get() as $file) {
                            Storage::disk(config('voxera.disk'))->delete($file->storage_key);
                        }
                        DB::table('response_attachments')->where('assessment_id', $assessment->id)->delete();
                    }
                    // Exports can contain the purged responses.
                    foreach (DB::table('reports')->where('assessment_id', $assessment->id)->whereNotNull('storage_key')->get() as $report) {
                        Storage::disk(config('voxera.disk'))->delete($report->storage_key);
                    }
                    DB::table('reports')->where('assessment_id', $assessment->id)->update(['status' => 'expired', 'storage_key' => null, 'updated_at' => now()]);
                });
            }
        });

        $this->removeDeletedAssessments($now);
        $this->removeUnrecordedFiles($now);

        return self::SUCCESS;
    }

    /** Deleted assessments can be recovered by an operator for 30 days, then they and their files are removed. */
    private function removeDeletedAssessments(CarbonInterface $now): void
    {
        foreach (Assessment::onlyTrashed()->where('deleted_at', '<=', $now->copy()->subDays(30))->pluck('id') as $id) {
            DB::transaction(function () use ($id) {
                $assessment = Assessment::onlyTrashed()->whereKey($id)->lockForUpdate()->first();
                if (! $assessment) {
                    return;
                }
                $files = DB::table('response_attachments')->where('assessment_id', $id)->pluck('storage_key')
                    ->merge(DB::table('reports')->where('assessment_id', $id)->whereNotNull('storage_key')->pluck('storage_key'));
                // A file that cannot be removed keeps its rows, so the next run tries again.
                if ($files->isNotEmpty() && ! Storage::disk(config('voxera.disk'))->delete($files->all())) {
                    return;
                }
                $assessment->forceDelete();
            });
        }
    }

    /** Removes files left behind by a failed write. New ones are kept, as their record may not be saved yet. */
    private function removeUnrecordedFiles(CarbonInterface $now): void
    {
        $disk = Storage::disk(config('voxera.disk'));
        $cutoff = $now->copy()->subDay()->getTimestamp();
        foreach (['attachments' => 'response_attachments', 'reports' => 'reports'] as $directory => $table) {
            foreach (array_chunk($disk->files($directory), 500) as $paths) {
                $recorded = DB::table($table)->whereIn('storage_key', $paths)->pluck('storage_key')->all();
                foreach (array_diff($paths, $recorded) as $path) {
                    if ($disk->lastModified($path) < $cutoff) {
                        $disk->delete($path);
                    }
                }
            }
        }
    }
}
