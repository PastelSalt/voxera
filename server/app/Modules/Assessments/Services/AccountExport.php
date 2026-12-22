<?php

namespace App\Modules\Assessments\Services;

use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Everything one account holds, for that account to download.
 *
 * Every column is named: a new one never leaves by accident. Answers are left out on purpose. They belong to the
 * people who gave them and are only released by an assessment's own reports, under its minimum group sizes.
 */
class AccountExport
{
    private const ASSESSMENT = ['id', 'title', 'slug', 'description', 'execution_mode', 'participation_mode', 'status',
        'accepted_responses_count', 'issued_credentials_count', 'published_at', 'starts_at', 'ends_at', 'closed_at', 'created_at', 'deleted_at'];

    private const CONFIGURATION = ['response_capacity', 'participant_capacity', 'max_attempts', 'timer_seconds', 'allow_incomplete_submission',
        'allow_email_receipt', 'min_group_size', 'comment_min_group_size', 'consent_notice', 'controller_name', 'controller_contact',
        'retention_days', 'scoring_enabled', 'settings_json'];

    public function for(User $user): array
    {
        $id = $user->id;

        return [
            'exported_at' => now()->toIso8601String(),
            'note' => 'Answers are not in this file. Download them from each assessment’s reports once its results can be shown.',
            'account' => $user->only(['id', 'name', 'email', 'email_verified_at', 'created_at']),
            'organizations' => $this->rows(DB::table('organization_members')->join('organizations', 'organizations.id', '=', 'organization_members.organization_id')
                ->where('user_id', $id)->get(['organizations.name', 'organization_members.org_role', 'organization_members.status', 'organization_members.joined_at'])),
            'assessments' => $this->assessments($id),
            'templates' => $this->rows(DB::table('templates')->where('creator_id', $id)->get(['id', 'title', 'category', 'scope', 'created_at']))
                ->map(fn (array $template) => $template + ['versions' => $this->rows(DB::table('template_versions')->where('template_id', $template['id'])
                    ->get(['version', 'change_summary', 'snapshot_json', 'published_at']), ['snapshot_json'])]),
            'question_bank' => $this->rows(DB::table('question_bank')->where('creator_id', $id)
                ->get(['title', 'description', 'question_type', 'default_options_json', 'default_validation_json', 'tags', 'created_at']),
                ['default_options_json', 'default_validation_json', 'tags']),
            'events' => $this->rows(DB::table('events')->where('creator_id', $id)->get(['id', 'title', 'slug', 'description', 'created_at']))
                ->map(fn (array $event) => $event + ['live_sessions' => $this->rows(DB::table('live_sessions')->where('event_id', $event['id'])
                    ->get(['title', 'speaker_or_track', 'status', 'created_at']))]),
            'frameworks' => $this->rows(DB::table('frameworks')->where('creator_id', $id)
                ->get(['name', 'code', 'version', 'disclaimer_notice', 'criteria_json', 'mappings', 'created_at']), ['criteria_json', 'mappings']),
            'reports' => $this->rows(DB::table('reports')->where('requested_by', $id)->get(['assessment_id', 'format', 'status', 'created_at'])),
            'abuse_reports' => $this->rows(DB::table('abuse_cases')->where('reported_by', $id)->get(['reason', 'status', 'resolution_note', 'created_at'])),
            'activity' => $this->rows(DB::table('audit_logs')->where('actor_user_id', $id)->orderBy('created_at')->get(['action', 'subject_id', 'reason', 'created_at'])),
            'sessions' => $this->rows(DB::table('personal_access_tokens')->where('tokenable_type', $user->getMorphClass())->where('tokenable_id', $id)
                ->get(['name', 'created_at', 'last_used_at', 'expires_at'])),
            'encryption_keys' => $this->rows(DB::table('user_encryption_keys')->where('user_id', $id)
                ->get(['key_version', 'algorithm', 'public_key_b64', 'fingerprint', 'is_active', 'created_at'])),
        ];
    }

    private function assessments(int $creator): Collection
    {
        return $this->rows(DB::table('assessments')->where('creator_id', $creator)->orderBy('created_at')->get(self::ASSESSMENT))
            ->map(function (array $assessment) {
                $configuration = $this->rows(DB::table('assessment_configurations')->where('assessment_id', $assessment['id'])
                    ->get(self::CONFIGURATION), ['settings_json'])->first();
                $questions = $this->rows(DB::table('assessment_questions')->where('assessment_id', $assessment['id'])->orderBy('display_order')
                    ->get(['id', 'section_id', 'title', 'question_type', 'display_order', 'required', 'config_json', 'visibility_rule']),
                    ['config_json', 'visibility_rule'])->groupBy('section_id');
                $sections = $this->rows(DB::table('assessment_sections')->where('assessment_id', $assessment['id'])->orderBy('display_order')
                    ->get(['id', 'title', 'description', 'display_order']))
                    ->map(fn (array $section) => $section + ['questions' => $questions->get($section['id'], collect())->values()]);

                // No dates: when a member's row changed could say when they answered.
                return $assessment + ['configuration' => $configuration, 'sections' => $sections,
                    'members' => $this->rows(DB::table('assessment_memberships')->where('assessment_id', $assessment['id'])
                        ->orderBy('participant_identifier')->get(['participant_identifier', 'display_label', 'status']))];
            });
    }

    /** Plain arrays, with stored JSON turned back into data. */
    private function rows(Collection $rows, array $json = []): Collection
    {
        return $rows->map(function (object $row) use ($json) {
            $values = (array) $row;
            foreach ($json as $column) {
                $values[$column] = $values[$column] === null ? null : json_decode($values[$column], true);
            }

            return $values;
        });
    }
}
