<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Older rows hold 15-minute times. Only the day is kept from now on.
        $day = DB::getDriverName() === 'pgsql' ? "date_trunc('day', submitted_at)" : "datetime(submitted_at, 'start of day')";
        foreach (['encrypted_responses', 'submission_receipts'] as $table) {
            DB::table($table)->update(['submitted_at' => DB::raw($day)]);
        }
    }

    public function down(): void
    {
        // The finer times are deliberately not recoverable.
    }
};
