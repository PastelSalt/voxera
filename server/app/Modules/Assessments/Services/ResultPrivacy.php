<?php

namespace App\Modules\Assessments\Services;

use App\Modules\Assessments\Models\Assessment;
use Illuminate\Support\Facades\DB;

class ResultPrivacy
{
    public function suppressed(Assessment $assessment): bool
    {
        return $assessment->participation_mode !== 'identified'
            && $assessment->accepted_responses_count > 0
            && $assessment->accepted_responses_count < $assessment->configuration->min_group_size;
    }

    public function summary(Assessment $assessment): array
    {
        $base = ['accepted_responses_count' => $assessment->accepted_responses_count,
            'min_group_size' => $assessment->configuration->min_group_size,
            'suppressed' => $this->suppressed($assessment),
            'e2ee_locked' => $assessment->configuration->e2ee_enabled, 'distributions' => null,
            'weighted_score_avg' => null, 'section_scores' => null];
        if ($base['suppressed'] || $base['e2ee_locked']) {
            return $base;
        }
        if ($assessment->configuration->scoring_enabled) {
            $average = DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->avg('score_total');
            $base['weighted_score_avg'] = $average === null ? null : round((float) $average, 2);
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
        if ($assessment->configuration->scoring_enabled) {
            $assessment->setRelation('questions', $questions);
        }
        $rows = DB::table('encrypted_responses')->where('assessment_id', $assessment->id)
            ->where('is_encrypted', false)->orderBy('id')->cursor();
        foreach ($rows as $row) {
            $answers = json_decode($row->payload_json, true) ?: [];
            if ($assessment->configuration->scoring_enabled) {
                foreach (app(WeightedScoring::class)->score($assessment, $answers)['sections'] as $section => $score) {
                    $sectionScores[$section] ??= ['sum' => 0, 'count' => 0];
                    $sectionScores[$section]['sum'] += $score;
                    $sectionScores[$section]['count']++;
                }
            }
            foreach ($distributions as $id => $_) {
                $value = $answers[$id] ?? null;
                $values = $questions[$id]->question_type === 'multiple_select' && is_array($value) ? $value : [$value];
                foreach ($values as $value) {
                    if (is_string($value) || is_numeric($value) || is_bool($value)) {
                        $label = is_bool($value) ? ($value ? 'true' : 'false') : (string) $value;
                        // Only count defined choices or bounded scale values.
                        $options = $questions[$id]->config_json['options'] ?? [];
                        if (! is_array($options)) {
                            $options = [];
                        }
                        $valid = in_array($label, array_map('strval', array_filter($options, 'is_scalar')), true)
                            || (in_array($questions[$id]->question_type, ['true_false', 'checkbox'], true) && in_array($label, ['true', 'false'], true))
                            || ($questions[$id]->question_type === 'likert_scale' && in_array($label, $questions[$id]->config_json['scale_points'] ?? [], true))
                            || ($questions[$id]->question_type === 'yes_no_na' && in_array($label, ['yes', 'no', 'na'], true))
                            || (in_array($questions[$id]->question_type, ['rating_scale', 'likert_scale', 'linear_scale'], true) && is_numeric($label) && (float) $label >= 0 && (float) $label <= 100);
                        if ($valid) {
                            $distributions[$id][$label] = ($distributions[$id][$label] ?? 0) + 1;
                        }
                    }
                }
            }
        }
        $base['distributions'] = $distributions;
        if ($assessment->configuration->scoring_enabled) {
            $base['section_scores'] = array_map(fn ($s) => round($s['sum'] / $s['count'], 2), $sectionScores);
        }

        return $base;
    }
}
