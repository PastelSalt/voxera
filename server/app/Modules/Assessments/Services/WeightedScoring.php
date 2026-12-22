<?php

namespace App\Modules\Assessments\Services;

use App\Modules\Assessments\Models\Assessment;

class WeightedScoring
{
    public function score(Assessment $assessment, array $answers): array
    {
        return $this->scorePrepared($this->prepare($assessment->questions), $answers);
    }

    /** Reads each question once, so scoring many responses does not decode its settings every time. */
    public function prepare(iterable $questions): array
    {
        $prepared = [];
        foreach ($questions as $question) {
            if ($question->weight > 0) {
                $prepared[] = [$question->id, $question->section_id, $question->question_type, $question->weight, $question->config_json ?? []];
            }
        }

        return $prepared;
    }

    public function scorePrepared(array $prepared, array $answers): array
    {
        $sum = 0.0;
        $weight = 0.0;
        $sections = [];
        foreach ($prepared as [$id, $section, $type, $w, $config]) {
            $value = $answers[$id] ?? null;
            if ($value === null || ! is_scalar($value) || $value === QuestionSchema::OPT_OUT) {
                continue;
            }
            $label = is_bool($value) ? ($value ? 'true' : 'false') : (string) $value;
            $score = $config['scores'][$label] ?? null;
            if ($score === null && $type === 'rating_scale' && is_numeric($value)) {
                $score = 100 * ($value - 1) / max(1, ($config['max_rating'] ?? 5) - 1);
            }
            if ($score === null && $type === 'linear_scale' && is_numeric($value)) {
                $min = $config['min'] ?? 0;
                $max = $config['max'] ?? 10;
                $score = 100 * ($value - $min) / max(1, $max - $min);
            }
            if (! is_numeric($score) || $score < 0 || $score > 100) {
                continue;
            }
            $sum += $score * $w;
            $weight += $w;
            $sections[$section] ??= ['sum' => 0, 'weight' => 0];
            $sections[$section]['sum'] += $score * $w;
            $sections[$section]['weight'] += $w;
        }

        return ['overall' => $weight ? round($sum / $weight, 2) : null,
            'sections' => array_map(fn ($s) => round($s['sum'] / $s['weight'], 2), $sections)];
    }
}
