<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Written answers and uploads can identify someone, so they wait for a larger group than totals.
        Schema::table('assessment_configurations', function (Blueprint $t) {
            $t->unsignedInteger('comment_min_group_size')->default(10);
        });
    }

    public function down(): void
    {
        Schema::table('assessment_configurations', function (Blueprint $t) {
            $t->dropColumn('comment_min_group_size');
        });
    }
};
