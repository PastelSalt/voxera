<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('assessment_questions', function (Blueprint $t) {
            $t->foreignUuid('source_question_id')->nullable()->constrained('question_bank')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('assessment_questions', fn (Blueprint $t) => $t->dropConstrainedForeignId('source_question_id'));
    }
};
