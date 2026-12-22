<?php

namespace Database\Seeders;

use App\Models\User;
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
        });
    }
}
