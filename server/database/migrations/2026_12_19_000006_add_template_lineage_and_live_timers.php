<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('assessments', function (Blueprint $t) {
            $t->foreignUuid('template_version_id')->nullable()->constrained('template_versions')->nullOnDelete();
        });
        Schema::table('live_sessions', function (Blueprint $t) {
            $t->timestampTz('timer_ends_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('live_sessions', fn (Blueprint $t) => $t->dropColumn('timer_ends_at'));
        Schema::table('assessments', fn (Blueprint $t) => $t->dropConstrainedForeignId('template_version_id'));
    }
};
