<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->softDeletesTz());
        Schema::table('assessment_configurations', fn (Blueprint $t) => $t->unsignedInteger('retention_days')->nullable());
    }

    public function down(): void
    {
        Schema::table('assessment_configurations', fn (Blueprint $t) => $t->dropColumn('retention_days'));
        Schema::table('users', fn (Blueprint $t) => $t->dropSoftDeletes());
    }
};
