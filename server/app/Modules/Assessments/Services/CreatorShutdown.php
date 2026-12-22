<?php

namespace App\Modules\Assessments\Services;

use App\Jobs\BroadcastLiveSnapshot;
use App\Modules\Assessments\Models\Assessment;
use Illuminate\Support\Facades\DB;

/** Stops everything that still accepts answers for a creator who can no longer manage it. */
class CreatorShutdown
{
    /** Call inside the transaction that deactivates the account. */
    public function close(int $creator, bool $delete = false): void
    {
        $ids = Assessment::where('creator_id', $creator)->lockForUpdate()->pluck('id');
        Assessment::whereIn('id', $ids)->whereIn('status', ['published', 'scheduled'])
            ->update(['status' => 'closed', 'closed_at' => now(), 'version' => DB::raw('version + 1')]);
        $sessions = DB::table('live_sessions')->whereIn('assessment_id', $ids)->where('status', '!=', 'closed')->pluck('id');
        DB::table('live_sessions')->whereIn('id', $sessions)->update(['status' => 'closed', 'timer_ends_at' => null, 'updated_at' => now()]);
        foreach ($sessions as $session) {
            BroadcastLiveSnapshot::schedule($session);
        }
        if ($delete) {
            Assessment::whereIn('id', $ids)->delete();
        }
    }
}
