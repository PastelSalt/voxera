<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('assessment_configurations')->where('min_group_size', '<', 3)->update(['min_group_size' => 3]);
        $this->constrain('min_group_size >= 3 AND comment_min_group_size >= 3');
    }

    public function down(): void
    {
        // Raised values stay raised: the earlier ones are not recorded.
        $this->constrain('min_group_size >= 1');
    }

    private function constrain(string $groups): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }
        DB::statement('ALTER TABLE assessment_configurations DROP CONSTRAINT IF EXISTS assessment_config_valid');
        DB::statement("ALTER TABLE assessment_configurations ADD CONSTRAINT assessment_config_valid CHECK ($groups AND (response_capacity IS NULL OR response_capacity > 0) AND (participant_capacity IS NULL OR participant_capacity > 0) AND (retention_days IS NULL OR retention_days > 0))");
    }
};
