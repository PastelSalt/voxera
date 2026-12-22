<?php

namespace App\Modules\Assessments\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class Audit
{
    public static function record(?int $actor, string $action, string $subject, ?string $reason = null): void
    {
        DB::table('audit_logs')->insert(['id' => (string) Str::uuid(), 'actor_user_id' => $actor,
            'action' => $action, 'subject_id' => $subject, 'reason' => $reason, 'created_at' => now()]);
    }
}
