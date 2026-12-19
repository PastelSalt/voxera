<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessment_memberships', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->string('participant_identifier', 255);
            $t->string('display_label', 160)->nullable();
            $t->string('status', 24)->default('pending');
            $t->timestampTz('invited_at');
            $t->timestampTz('submitted_bucket_at')->nullable();
            $t->timestampsTz();
            $t->unique(['assessment_id', 'participant_identifier']);
        });
        Schema::create('invitation_credentials', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->foreignUuid('membership_id')->nullable()->constrained('assessment_memberships')->cascadeOnDelete();
            $t->string('credential_hash', 64)->unique();
            $t->string('status', 24)->default('active');
            $t->timestampTz('redeemed_at')->nullable();
            $t->timestampTz('revoked_at')->nullable();
            $t->timestampTz('expires_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('unlinked_submission_tokens', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->string('token_hash', 64)->unique();
            $t->timestampTz('expires_at');
            $t->timestampTz('consumed_at')->nullable();
        });
        Schema::create('encrypted_responses', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->foreignId('respondent_user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->boolean('is_encrypted');
            $t->unsignedInteger('encryption_key_version')->nullable();
            $t->json('payload_json');
            $t->decimal('score_total', 10, 2)->nullable();
            $t->timestampTz('submitted_at');
            $t->index(['assessment_id', 'submitted_at']);
        });
        Schema::create('submission_receipts', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->string('reference_code', 32)->unique();
            $t->timestampTz('submitted_at');
            $t->boolean('receipt_requested')->default(false);
        });
        Schema::create('idempotency_keys', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->string('key_hash', 64);
            $t->string('payload_hash', 64);
            $t->string('reference_code', 32);
            $t->timestampTz('expires_at');
            $t->timestampTz('created_at');
            $t->unique(['assessment_id', 'key_hash']);
        });
        Schema::create('receipt_delivery_records', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->string('reference_code', 32);
            $t->text('recipient_email_encrypted')->nullable();
            $t->string('status', 24)->default('queued');
            $t->timestampTz('sent_at')->nullable();
            $t->timestampTz('purge_after')->index();
            $t->timestampTz('created_at');
        });
    }

    public function down(): void
    {
        foreach (['receipt_delivery_records', 'idempotency_keys', 'submission_receipts', 'encrypted_responses', 'unlinked_submission_tokens', 'invitation_credentials', 'assessment_memberships'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
