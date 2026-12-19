<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('templates', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('creator_id')->constrained('users');
            $t->string('title', 200);
            $t->string('category', 100)->nullable();
            $t->string('scope', 24)->default('personal');
            $t->timestampTz('archived_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('template_versions', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('template_id')->constrained()->cascadeOnDelete();
            $t->string('version', 20);
            $t->text('change_summary');
            $t->json('snapshot_json');
            $t->foreignId('author_id')->constrained('users');
            $t->timestampTz('published_at');
            $t->unique(['template_id', 'version']);
        });
        Schema::create('question_bank', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('creator_id')->constrained('users');
            $t->string('title', 500);
            $t->text('description')->nullable();
            $t->string('question_type', 40);
            $t->json('default_options_json')->nullable();
            $t->json('default_validation_json')->nullable();
            $t->json('tags')->nullable();
            $t->timestampTz('archived_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('organizations', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->string('name', 200);
            $t->json('settings')->nullable();
            $t->timestampsTz();
        });
        Schema::create('organization_members', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('organization_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('org_role', 24);
            $t->timestampsTz();
            $t->unique(['organization_id', 'user_id']);
        });
        Schema::create('frameworks', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('creator_id')->constrained('users');
            $t->string('name', 200);
            $t->string('code', 80)->unique();
            $t->json('criteria_json');
            $t->json('mappings')->nullable();
            $t->timestampsTz();
        });
        Schema::create('audit_logs', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('action', 80);
            $t->string('subject_id', 100)->nullable();
            $t->text('reason')->nullable();
            $t->timestampTz('created_at');
        });
        Schema::create('events', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('creator_id')->constrained('users');
            $t->string('title', 200);
            $t->string('slug', 100)->unique();
            $t->text('description')->nullable();
            $t->timestampTz('starts_at')->nullable();
            $t->timestampTz('ends_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('live_sessions', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('event_id')->nullable()->constrained('events')->cascadeOnDelete();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->string('title', 200);
            $t->string('speaker_or_track', 160)->nullable();
            $t->string('code', 6)->unique();
            $t->string('status', 24)->default('waiting');
            $t->unsignedInteger('timer_seconds')->nullable();
            $t->timestampsTz();
        });
        Schema::create('reports', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->foreignId('requested_by')->constrained('users');
            $t->string('format', 24);
            $t->string('status', 24)->default('queued');
            $t->string('storage_key')->nullable();
            $t->timestampTz('expires_at')->nullable();
            $t->timestampsTz();
        });
    }

    public function down(): void
    {
        foreach (['reports', 'live_sessions', 'events', 'audit_logs', 'frameworks', 'organization_members', 'organizations', 'question_bank', 'template_versions', 'templates'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
