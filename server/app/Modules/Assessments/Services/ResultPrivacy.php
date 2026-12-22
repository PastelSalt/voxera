<?php

namespace App\Modules\Assessments\Services;

use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Models\AssessmentQuestion;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ResultPrivacy
{
    /** Answers written or uploaded in someone's own words. */
    private const WRITTEN = ['short_answer', 'long_answer', 'file_attachment'];

    public function suppressed(Assessment $assessment): bool
    {
        return $this->withheld($assessment) !== null;
    }

    /**
     * Why anonymous answers may not be shown yet: `open` while they can still arrive, so a change in
     * the totals cannot be tied to one person, or `small_group` when too few people answered.
     */
    public function withheld(Assessment $assessment): ?string
    {
        if ($assessment->participation_mode === 'identified') {
            return null;
        }
        if (! $this->answeringEnded($assessment)) {
            return 'open';
        }
        $count = $assessment->accepted_responses_count;

        return $count > 0 && $count < $assessment->configuration->min_group_size ? 'small_group' : null;
    }

    /** @return list<string> ids of the written questions while too few people answered to show them */
    public function withheldQuestions(Assessment $assessment): array
    {
        $config = $assessment->configuration;
        if ($assessment->participation_mode === 'identified'
            || $assessment->accepted_responses_count >= max($config->min_group_size, $config->comment_min_group_size)) {
            return [];
        }

        return $assessment->questions()->whereIn('question_type', self::WRITTEN)->pluck('id')->all();
    }

    public function answeringEnded(Assessment $assessment): bool
    {
        if (in_array($assessment->status, ['closed', 'archived'], true) || $assessment->ends_at?->isPast()) {
            return true;
        }

        // A closed or timed-out live session takes no more answers and cannot be activated again.
        return $assessment->execution_mode === 'live' && DB::table('live_sessions')->where('assessment_id', $assessment->id)
            ->where(fn ($query) => $query->where('status', 'closed')->orWhere('timer_ends_at', '<=', now()))->exists();
    }

    public function summary(Assessment $assessment): array
    {
        $base = ['accepted_responses_count' => $assessment->accepted_responses_count,
            'min_group_size' => $assessment->configuration->min_group_size,
            'comment_min_group_size' => $assessment->configuration->comment_min_group_size,
            'comments_withheld' => $this->withheldQuestions($assessment) !== [],
            'suppressed' => $this->suppressed($assessment),
            'withheld' => $this->withheld($assessment),
            'e2ee_locked' => $assessment->configuration->e2ee_enabled, 'distributions' => null,
            'numbers' => null, 'matrices' => null, 'weighted_score_avg' => null, 'section_scores' => null];
        if ($base['suppressed'] || $base['e2ee_locked']) {
            return $base;
        }
        // Totals are read on every poll of a results or live page, so they are worked out once per state.
        $key = implode(':', ['analytics', $assessment->id, $assessment->version, $assessment->accepted_responses_count]);

        return Cache::remember($key, now()->addDay(), fn () => $this->totals($assessment)) + $base;
    }

    private function totals(Assessment $assessment): array
    {
        $totals = [];
        if ($assessment->configuration->scoring_enabled) {
            $average = DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->avg('score_total');
            $totals['weighted_score_avg'] = $average === null ? null : round((float) $average, 2);
        }
        $questions = $assessment->questions()->get()->keyBy('id');
        $distributions = [];
        foreach ($questions as $id => $question) {
            if (! in_array($question->question_type, ['multiple_choice', 'multiple_select', 'dropdown', 'true_false', 'checkbox', 'yes_no_na', 'rating_scale', 'likert_scale', 'linear_scale'], true)) {
                continue;
            }
            $distributions[$id] = [];
        }
        $sectionScores = [];
        $choices = [];
        $numbers = [];
        $matrices = [];
        foreach ($questions as $id => $question) {
            if ($question->question_type === 'number') {
                $numbers[$id] = ['count' => 0, 'sum' => 0, 'opted_out' => 0];
            } elseif ($question->question_type === 'matrix') {
                $matrices[$id] = [];
            }
        }
        foreach ($distributions as $id => $_) {
            $choices[$id] = [$questions[$id]->question_type, $this->definedChoices($questions[$id])];
        }
        $scorer = app(WeightedScoring::class);
        $scoring = $assessment->configuration->scoring_enabled ? $scorer->prepare($questions) : null;
        $rows = DB::table('encrypted_responses')->where('assessment_id', $assessment->id)
            ->where('is_encrypted', false)->orderBy('id')->cursor();
        foreach ($rows as $row) {
            $answers = json_decode($row->payload_json, true) ?: [];
            if ($scoring !== null) {
                foreach ($scorer->scorePrepared($scoring, $answers)['sections'] as $section => $score) {
                    $sectionScores[$section] ??= ['sum' => 0, 'count' => 0];
                    $sectionScores[$section]['sum'] += $score;
                    $sectionScores[$section]['count']++;
                }
            }
            foreach ($numbers as $id => $_) {
                $value = $answers[$id] ?? null;
                if (is_int($value) || is_float($value)) {
                    $numbers[$id]['count']++;
                    $numbers[$id]['sum'] += $value;
                } elseif ($value === QuestionSchema::OPT_OUT) {
                    $numbers[$id]['opted_out']++;
                }
            }
            foreach ($matrices as $id => $_) {
                $config = $questions[$id]->config_json ?? [];
                foreach (is_array($answers[$id] ?? null) ? $answers[$id] : [] as $rowName => $column) {
                    if (in_array((string) $rowName, $config['rows'] ?? [], true)
                        && (in_array($column, $config['columns'] ?? [], true) || $column === QuestionSchema::OPT_OUT)) {
                        $matrices[$id][$rowName][$column] = ($matrices[$id][$rowName][$column] ?? 0) + 1;
                    }
                }
            }
            foreach ($choices as $id => [$type, $defined]) {
                $value = $answers[$id] ?? null;
                foreach ($type === 'multiple_select' && is_array($value) ? $value : [$value] as $value) {
                    if (! is_string($value) && ! is_numeric($value) && ! is_bool($value)) {
                        continue;
                    }
                    $label = is_bool($value) ? ($value ? 'true' : 'false') : (string) $value;
                    // Only count defined choices or bounded scale values.
                    $scale = in_array($type, ['rating_scale', 'likert_scale', 'linear_scale'], true)
                        && is_numeric($label) && (float) $label >= 0 && (float) $label <= 100;
                    if (isset($defined[$label]) || $scale) {
                        $distributions[$id][$label] = ($distributions[$id][$label] ?? 0) + 1;
                    }
                }
            }
        }
        $totals['distributions'] = $distributions;
        // No minimum or maximum: either would be one person's own answer.
        $totals['numbers'] = array_map(fn ($n) => ['count' => $n['count'], 'average' => $n['count'] ? round($n['sum'] / $n['count'], 2) : null,
            'opted_out' => $n['opted_out']], $numbers);
        $totals['matrices'] = $matrices;
        if ($assessment->configuration->scoring_enabled) {
            $totals['section_scores'] = array_map(fn ($s) => round($s['sum'] / $s['count'], 2), $sectionScores);
        }

        return $totals;
    }

    /** @return array<string, true> */
    private function definedChoices(AssessmentQuestion $question): array
    {
        $config = $question->config_json ?? [];
        $options = is_array($config['options'] ?? null) ? array_map('strval', array_filter($config['options'], 'is_scalar')) : [];
        $fixed = match ($question->question_type) {
            'true_false', 'checkbox' => ['true', 'false'],
            'yes_no_na' => ['yes', 'no', 'na'],
            'likert_scale' => array_map('strval', array_filter($config['scale_points'] ?? [], 'is_scalar')),
            default => [],
        };
        if (isset($config['opt_out'])) {
            $fixed[] = QuestionSchema::OPT_OUT;
        }

        return array_fill_keys([...$options, ...$fixed], true);
    }
}
