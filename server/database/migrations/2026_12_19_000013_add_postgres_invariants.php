<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }
        DB::statement('ALTER TABLE assessments ADD CONSTRAINT assessments_counts_nonnegative CHECK (accepted_responses_count >= 0 AND issued_credentials_count >= 0)');
        DB::statement('ALTER TABLE assessments ADD CONSTRAINT assessments_schedule_valid CHECK (starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at)');
        DB::statement('ALTER TABLE assessment_configurations ADD CONSTRAINT assessment_config_valid CHECK (min_group_size >= 1 AND (response_capacity IS NULL OR response_capacity > 0) AND (participant_capacity IS NULL OR participant_capacity > 0) AND (retention_days IS NULL OR retention_days > 0))');
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }
        DB::statement('ALTER TABLE assessment_configurations DROP CONSTRAINT IF EXISTS assessment_config_valid');
        DB::statement('ALTER TABLE assessments DROP CONSTRAINT IF EXISTS assessments_schedule_valid');
        DB::statement('ALTER TABLE assessments DROP CONSTRAINT IF EXISTS assessments_counts_nonnegative');
    }
};
