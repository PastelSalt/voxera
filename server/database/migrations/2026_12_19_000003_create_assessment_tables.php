<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessments', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('creator_id')->constrained('users');
            $t->string('title', 200);
            $t->string('slug', 100)->unique();
            $t->text('description')->nullable();
            $t->string('execution_mode', 24)->default('structured');
            $t->string('participation_mode', 40);
            $t->string('status', 24)->default('draft');
            $t->unsignedInteger('accepted_responses_count')->default(0);
            $t->unsignedInteger('issued_credentials_count')->default(0);
            $t->unsignedInteger('version')->default(1);
            $t->timestampTz('starts_at')->nullable();
            $t->timestampTz('ends_at')->nullable();
            $t->timestampTz('published_at')->nullable();
            $t->timestampTz('closed_at')->nullable();
            $t->timestampsTz();
            $t->softDeletesTz();
            $t->index(['creator_id', 'status']);
            $t->index(['status', 'starts_at', 'ends_at']);
        });
        Schema::create('assessment_configurations', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->unique()->constrained()->cascadeOnDelete();
            $t->unsignedInteger('response_capacity')->nullable();
            $t->unsignedInteger('participant_capacity')->nullable();
            $t->unsignedInteger('max_attempts')->default(1);
            $t->unsignedInteger('timer_seconds')->nullable();
            $t->boolean('allow_incomplete_submission')->default(false);
            $t->boolean('allow_email_receipt')->default(true);
            $t->boolean('e2ee_enabled')->default(false);
            $t->unsignedInteger('encryption_key_version')->nullable();
            $t->text('encryption_public_key')->nullable();
            $t->unsignedInteger('min_group_size')->default(5);
            $t->text('consent_notice')->nullable();
            $t->boolean('scoring_enabled')->default(false);
            $t->json('settings_json')->nullable();
            $t->timestampsTz();
        });
        Schema::create('assessment_sections', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->string('title', 200);
            $t->text('description')->nullable();
            $t->unsignedInteger('display_order');
            $t->timestampsTz();
        });
        Schema::create('assessment_questions', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('section_id')->constrained('assessment_sections')->cascadeOnDelete();
            $t->string('title', 500);
            $t->string('question_type', 40);
            $t->unsignedInteger('display_order');
            $t->boolean('required')->default(false);
            $t->json('config_json')->nullable();
            $t->json('visibility_rule')->nullable();
            $t->decimal('weight', 5, 2)->default(1);
            $t->timestampsTz();
        });
    }

    public function down(): void
    {
        foreach (['assessment_questions', 'assessment_sections', 'assessment_configurations', 'assessments'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
