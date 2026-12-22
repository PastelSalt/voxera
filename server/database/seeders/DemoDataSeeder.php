<?php

namespace Database\Seeders;

use App\Jobs\GenerateAssessmentReport;
use App\Models\User;
use App\Modules\Assessments\Models\AssessmentQuestion;
use App\Modules\Assessments\Services\WeightedScoring;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Ramsey\Uuid\Uuid;
use RuntimeException;

class DemoDataSeeder extends Seeder
{
    private function id(string $name): string
    {
        return Uuid::uuid5(Uuid::NAMESPACE_URL, 'https://voxera.test/demo/'.$name)->toString();
    }

    private function user(string $email, string $name, string $role): User
    {
        $user = User::firstOrCreate(['email' => $email], [
            'name' => $name,
            'password' => Hash::make('VoxeraDemo123!'),
        ]);
        if ($user->wasRecentlyCreated) {
            $user->forceFill(['role' => $role, 'email_verified_at' => now()])->save();
        }

        return $user;
    }

    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            throw new RuntimeException('Demo data can only be seeded in local or testing environments.');
        }
        $connection = DB::connection();
        if ($connection->getDriverName() !== 'sqlite'
            && ! ($connection->getDriverName() === 'pgsql' && in_array($connection->getConfig('host'), ['localhost', '127.0.0.1', '::1'], true))) {
            throw new RuntimeException('Demo data requires a local SQLite or PostgreSQL database.');
        }

        DB::transaction(function () {
            $creator = $this->user('creator@demo.voxera.test', 'Demo Creator', 'creator');
            $this->user('admin@demo.voxera.test', 'Demo Administrator', 'platform_admin');
            $org = $this->id('organization');
            DB::table('organizations')->insertOrIgnore(['id' => $org, 'name' => 'Demo Research Team', 'created_at' => now(), 'updated_at' => now()]);
            DB::table('organization_members')->insertOrIgnore([
                'id' => $this->id('organization-member'), 'organization_id' => $org, 'user_id' => $creator->id,
                'org_role' => 'org_admin', 'status' => 'active', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);

            $bank = $this->id('question-bank');
            DB::table('question_bank')->insertOrIgnore([
                'id' => $bank, 'creator_id' => $creator->id, 'title' => 'How useful was the session?',
                'question_type' => 'rating_scale', 'default_options_json' => json_encode(['max_rating' => 5]),
                'tags' => json_encode(['feedback']), 'created_at' => now(), 'updated_at' => now(),
            ]);
            $template = $this->id('template');
            $version = $this->id('template-version');
            $snapshot = ['schema_version' => 1, 'sections' => [['title' => 'Session feedback', 'questions' => [
                ['id' => 'rating', 'title' => 'How useful was the session?', 'question_type' => 'rating_scale',
                    'required' => true, 'config_json' => ['max_rating' => 5], 'weight' => 1],
            ]]]];
            DB::table('templates')->insertOrIgnore(['id' => $template, 'creator_id' => $creator->id, 'title' => 'Session feedback',
                'category' => 'Feedback', 'scope' => 'organization', 'organization_id' => $org, 'created_at' => now(), 'updated_at' => now()]);
            DB::table('template_versions')->insertOrIgnore(['id' => $version, 'template_id' => $template, 'version' => 'v1.0',
                'change_summary' => 'Demo template', 'snapshot_json' => json_encode($snapshot), 'author_id' => $creator->id, 'published_at' => now()]);
            DB::table('frameworks')->insertOrIgnore(['id' => $this->id('framework'), 'creator_id' => $creator->id,
                'organization_id' => $org, 'name' => 'Demo Learning Review', 'code' => 'DEMO-LEARNING',
                'version' => '1.0', 'disclaimer_notice' => 'A custom evaluation framework for demonstration.',
                'criteria_json' => json_encode([['code' => 'usefulness', 'title' => 'Usefulness']]),
                'mappings' => json_encode([]), 'created_at' => now(), 'updated_at' => now()]);

            foreach ([
                'feedback' => ['Workshop Feedback', 'structured', 'fully_anonymous', 'published', 6],
                'draft' => ['Course Review Draft', 'structured', 'anonymous_visible_membership', 'draft', 0],
                'live' => ['Conference Live Poll', 'live', 'fully_anonymous', 'published', 0],
                'closed' => ['Orientation Feedback (closed)', 'structured', 'fully_anonymous', 'closed', 6],
            ] as $key => [$title, $execution, $mode, $status, $count]) {
                $assessment = $this->id('assessment-'.$key);
                $inserted = DB::table('assessments')->insertOrIgnore([
                    'id' => $assessment, 'creator_id' => $creator->id, 'template_version_id' => $version,
                    'title' => $title, 'slug' => 'demo-'.$key, 'description' => 'Local demonstration assessment.',
                    'execution_mode' => $execution, 'participation_mode' => $mode, 'status' => $status,
                    'accepted_responses_count' => $count, 'issued_credentials_count' => 0, 'version' => 1,
                    'published_at' => $status === 'draft' ? null : now()->subDays(2), 'closed_at' => $status === 'closed' ? now()->subDay() : null,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
                if (! $inserted) {
                    continue;
                }
                DB::table('assessment_configurations')->insert(['id' => $this->id('config-'.$key), 'assessment_id' => $assessment,
                    'consent_notice' => 'Your feedback will be used to improve the session.', 'scoring_enabled' => true, 'min_group_size' => 5,
                    'controller_name' => 'Demo Research Team', 'controller_contact' => 'research@demo.voxera.test', 'retention_days' => 90]);
                $section = $this->id('section-'.$key);
                $question = $this->id('question-'.$key);
                DB::table('assessment_sections')->insert(['id' => $section, 'assessment_id' => $assessment,
                    'title' => 'Session feedback', 'display_order' => 0, 'created_at' => now(), 'updated_at' => now()]);
                DB::table('assessment_questions')->insert(['id' => $question, 'assessment_id' => $assessment, 'section_id' => $section,
                    'source_question_id' => $bank, 'title' => 'How useful was the session?', 'question_type' => 'rating_scale',
                    'display_order' => 0, 'required' => true, 'config_json' => json_encode(['max_rating' => 5]),
                    'weight' => 1, 'created_at' => now(), 'updated_at' => now()]);
                for ($i = 0; $i < $count; $i++) {
                    $rating = [4, 5, 3, 4, 5, 4][$i];
                    DB::table('encrypted_responses')->insert(['id' => $this->id('response-'.$key.'-'.$i),
                        'assessment_id' => $assessment, 'respondent_user_id' => null, 'is_encrypted' => false,
                        'payload_json' => json_encode([$question => $rating]), 'score_total' => ($rating - 1) * 25,
                        'submitted_at' => now()->subDay()->startOfDay()]);
                }
            }

            $event = $this->id('event');
            DB::table('events')->insertOrIgnore(['id' => $event, 'creator_id' => $creator->id, 'title' => 'Demo Conference',
                'slug' => 'demo-conference', 'description' => 'A local live-session demonstration.', 'created_at' => now(), 'updated_at' => now()]);
            DB::table('live_sessions')->insertOrIgnore(['id' => $this->id('live-session'), 'event_id' => $event,
                'assessment_id' => $this->id('assessment-live'), 'title' => 'Audience Poll', 'code' => 'DEMR23',
                'status' => 'active', 'created_at' => now(), 'updated_at' => now()]);

            $this->studies($creator, $org);
            $this->otherScreens($creator, $org);
        });
        $this->report($this->id('assessment-course-review'));
    }

    /** Longer studies that between them ask every kind of question. */
    private function studies(User $creator, string $org): void
    {
        $course = $this->template('course-review', 'Course review', $creator, $org, DemoStudies::courseReview());
        $openDay = $this->template('open-day', 'Open day survey', $creator, $org, DemoStudies::openDay());
        $pulse = $this->template('pulse', 'Workplace pulse', $creator, $org, DemoStudies::workplacePulse());

        // key => [title, description, template, sections, answers, status, days ago]
        foreach ([
            'course-review-before' => ['Course Review, last term', 'What last term\'s class said about the course.', $course,
                DemoStudies::courseReview(), DemoStudies::courseReviewAnswers(11), 'closed', 110],
            'course-review' => ['Course Review', 'What should this course keep, and what should it change?', $course,
                DemoStudies::courseReview(), DemoStudies::courseReviewAnswers(14), 'closed', 4],
            'pulse' => ['Workplace Pulse', 'A short monthly check on how work is going.', $pulse,
                DemoStudies::workplacePulse(), DemoStudies::workplacePulseAnswers(12), 'closed', 9],
            'open-day' => ['Open Day Survey', 'Tell us how your visit went.', $openDay,
                DemoStudies::openDay(), DemoStudies::openDayAnswers(9), 'published', 2],
        ] as $key => $study) {
            $this->study($creator, $key, ...$study);
        }
    }

    private function study(User $creator, string $key, string $title, string $description, string $version, array $sections, array $answers, string $status, int $ago): void
    {
        $assessment = $this->id('assessment-'.$key);
        $inserted = DB::table('assessments')->insertOrIgnore([
            'id' => $assessment, 'creator_id' => $creator->id, 'template_version_id' => $version,
            'title' => $title, 'slug' => 'demo-'.$key, 'description' => $description,
            'execution_mode' => 'structured', 'participation_mode' => 'fully_anonymous', 'status' => $status,
            'accepted_responses_count' => count($answers), 'issued_credentials_count' => 0, 'version' => 1,
            'published_at' => now()->subDays($ago + 7), 'closed_at' => $status === 'closed' ? now()->subDays($ago) : null,
            'created_at' => now()->subDays($ago + 8), 'updated_at' => now()->subDays($ago),
        ]);
        if (! $inserted) {
            return;
        }
        DB::table('assessment_configurations')->insert(['id' => $this->id('config-'.$key), 'assessment_id' => $assessment,
            'consent_notice' => 'Your answers are used to improve what we offer. Do not write your name.', 'scoring_enabled' => true,
            'min_group_size' => 5, 'comment_min_group_size' => 10,
            'controller_name' => 'Demo Research Team', 'controller_contact' => 'research@demo.voxera.test', 'retention_days' => 180]);

        $ids = [];
        $order = 0;
        foreach ($sections as $s => [$heading, $questions]) {
            $section = $this->id("section-$key-$s");
            DB::table('assessment_sections')->insert(['id' => $section, 'assessment_id' => $assessment,
                'title' => $heading, 'display_order' => $s, 'created_at' => now(), 'updated_at' => now()]);
            foreach ($questions as $question) {
                [$name, $text, $type, $required, $config] = $question;
                $ids[$name] = $this->id("question-$key-$name");
                $rule = isset($question[5]) ? ['question_id' => $ids[$question[5][0]], 'operator' => 'equals', 'value' => $question[5][1]] : null;
                DB::table('assessment_questions')->insert(['id' => $ids[$name], 'assessment_id' => $assessment, 'section_id' => $section,
                    'title' => $text, 'question_type' => $type, 'display_order' => $order++, 'required' => $required,
                    'config_json' => json_encode((object) $config), 'visibility_rule' => $rule ? json_encode($rule) : null,
                    'weight' => 1, 'created_at' => now(), 'updated_at' => now()]);
            }
        }

        $scorer = app(WeightedScoring::class);
        $scoring = $scorer->prepare(AssessmentQuestion::where('assessment_id', $assessment)->get());
        foreach ($answers as $i => $answer) {
            $payload = [];
            foreach ($answer as $name => $value) {
                $payload[$ids[$name]] = $value;
            }
            DB::table('encrypted_responses')->insert(['id' => $this->id("response-$key-$i"),
                'assessment_id' => $assessment, 'respondent_user_id' => null, 'is_encrypted' => false,
                'payload_json' => json_encode($payload), 'score_total' => $scorer->scorePrepared($scoring, $payload)['overall'],
                'submitted_at' => now()->subDays($ago + 1)->startOfDay()]);
        }
    }

    /** Returns the id of the template's first version. */
    private function template(string $key, string $title, User $creator, string $org, array $sections): string
    {
        $template = $this->id('template-'.$key);
        $version = $this->id('template-version-'.$key);
        $snapshot = ['schema_version' => 1, 'sections' => array_map(fn (array $section) => ['title' => $section[0],
            'questions' => array_map(fn (array $question) => ['id' => $question[0], 'title' => $question[1], 'question_type' => $question[2],
                'required' => $question[3], 'config_json' => (object) $question[4], 'weight' => 1], $section[1])], $sections)];
        DB::table('templates')->insertOrIgnore(['id' => $template, 'creator_id' => $creator->id, 'title' => $title,
            'category' => 'Feedback', 'scope' => 'organization', 'organization_id' => $org, 'created_at' => now(), 'updated_at' => now()]);
        DB::table('template_versions')->insertOrIgnore(['id' => $version, 'template_id' => $template, 'version' => 'v1.0',
            'change_summary' => 'First version', 'snapshot_json' => json_encode($snapshot), 'author_id' => $creator->id, 'published_at' => now()]);

        return $version;
    }

    /** Enough on the members, question bank, invitation and moderation screens to show how they read. */
    private function otherScreens(User $creator, string $org): void
    {
        $colleague = $this->user('colleague@demo.voxera.test', 'Demo Colleague', 'creator');
        DB::table('organization_members')->insertOrIgnore([
            'id' => $this->id('organization-colleague'), 'organization_id' => $org, 'user_id' => $colleague->id,
            'org_role' => 'viewer', 'status' => 'active', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now(),
        ]);
        foreach ([
            'keep' => ['What should we keep doing?', 'long_answer', []],
            'pace' => ['How was the pace?', 'likert_scale', ['scale_points' => ['Too slow', 'About right', 'Too fast']]],
            'again' => ['Would you come again?', 'yes_no_na', []],
        ] as $key => [$title, $type, $options]) {
            DB::table('question_bank')->insertOrIgnore(['id' => $this->id('question-bank-'.$key), 'creator_id' => $creator->id,
                'title' => $title, 'question_type' => $type, 'default_options_json' => json_encode((object) $options),
                'tags' => json_encode(['feedback']), 'created_at' => now(), 'updated_at' => now()]);
        }
        foreach (['student-01', 'student-02', 'student-03'] as $who) {
            $member = $this->id('member-'.$who);
            $added = DB::table('assessment_memberships')->insertOrIgnore(['id' => $member, 'assessment_id' => $this->id('assessment-draft'),
                'participant_identifier' => $who.'@demo.voxera.test', 'status' => 'pending', 'invited_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
            if ($added) {
                // The code itself is thrown away: only its hash is ever stored.
                DB::table('invitation_credentials')->insert(['id' => $this->id('credential-'.$who), 'assessment_id' => $this->id('assessment-draft'),
                    'membership_id' => $member, 'credential_hash' => hash('sha256', random_bytes(32)), 'status' => 'active', 'created_at' => now(), 'updated_at' => now()]);
                DB::table('assessments')->where('id', $this->id('assessment-draft'))->increment('issued_credentials_count');
            }
        }
        DB::table('abuse_cases')->insertOrIgnore(['id' => $this->id('abuse-case'), 'assessment_id' => $this->id('assessment-live'),
            'reported_by' => $colleague->id, 'reason' => 'Made-up report: the description did not say who was asking.',
            'status' => 'resolved', 'resolution_note' => 'Checked. The organiser is named on the first screen.', 'created_at' => now()->subDays(6), 'updated_at' => now()->subDays(5)]);
        foreach (['published' => 11, 'closed' => 4] as $action => $days) {
            DB::table('audit_logs')->insertOrIgnore(['id' => $this->id('audit-'.$action), 'actor_user_id' => $creator->id,
                'action' => 'assessment.'.$action, 'subject_id' => $this->id('assessment-course-review'), 'created_at' => now()->subDays($days)]);
        }
    }

    /** A finished CSV export, so that the reports screen has one to download for its first quarter of an hour. */
    private function report(string $assessment): void
    {
        $id = $this->id('report');
        $creator = DB::table('assessments')->where('id', $assessment)->value('creator_id');
        if (DB::table('reports')->insertOrIgnore(['id' => $id, 'assessment_id' => $assessment, 'requested_by' => $creator,
            'format' => 'csv', 'status' => 'queued', 'created_at' => now(), 'updated_at' => now()])) {
            GenerateAssessmentReport::dispatchSync($id);
        }
    }
}
