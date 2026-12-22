<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Who is asking, shown to participants before they answer.
        Schema::table('assessment_configurations', function (Blueprint $t) {
            $t->string('controller_name', 200)->nullable();
            $t->string('controller_contact', 200)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('assessment_configurations', function (Blueprint $t) {
            $t->dropColumn(['controller_name', 'controller_contact']);
        });
    }
};
