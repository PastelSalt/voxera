<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const COLUMNS = [
        'abuse_cases' => ['assessment_id', 'reported_by'],
        'assessment_questions' => ['assessment_id', 'section_id', 'source_question_id'],
        'assessment_sections' => ['assessment_id'],
        'assessments' => ['template_version_id'],
        'audit_logs' => ['actor_user_id'],
        'encrypted_responses' => ['respondent_user_id'],
        'events' => ['creator_id'],
        'frameworks' => ['creator_id', 'organization_id'],
        'invitation_credentials' => ['assessment_id', 'membership_id'],
        'live_sessions' => ['event_id'],
        'organization_members' => ['user_id'],
        'question_bank' => ['creator_id'],
        'receipt_delivery_records' => ['assessment_id'],
        'reports' => ['assessment_id', 'requested_by'],
        'response_attachments' => ['assessment_id'],
        'submission_receipts' => ['assessment_id'],
        'template_versions' => ['author_id'],
        'templates' => ['creator_id', 'organization_id'],
        'unlinked_submission_tokens' => ['assessment_id', 'invitation_credential_id'],
    ];

    public function up(): void
    {
        foreach (self::COLUMNS as $table => $columns) {
            Schema::table($table, function (Blueprint $blueprint) use ($columns) {
                foreach ($columns as $column) {
                    $blueprint->index($column);
                }
            });
        }
    }

    public function down(): void
    {
        foreach (self::COLUMNS as $table => $columns) {
            Schema::table($table, function (Blueprint $blueprint) use ($columns) {
                foreach ($columns as $column) {
                    $blueprint->dropIndex([$column]);
                }
            });
        }
    }
};
