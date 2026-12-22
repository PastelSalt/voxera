<?php

namespace App\Jobs;

use App\Events\LiveSessionSnapshot;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class BroadcastLiveSnapshot implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [1, 5];

    public int $timeout = 15;

    public function __construct(public string $sessionId) {}

    public static function schedule(string $sessionId): void
    {
        if (Cache::add('live:snapshot:'.$sessionId, true, 1)) {
            self::dispatch($sessionId)->delay(now()->addSecond())->afterCommit();
        }
    }

    public function handle(ResultPrivacy $privacy): void
    {
        $session = DB::table('live_sessions')->where('id', $this->sessionId)->first();
        if (! $session) {
            return;
        }
        $assessment = Assessment::find($session->assessment_id);
        if (! $assessment) {
            return;
        }
        event(new LiveSessionSnapshot($this->sessionId, ['status' => $session->status,
            'timer_ends_at' => $session->timer_ends_at, 'results' => $privacy->summary($assessment)]));
    }
}
