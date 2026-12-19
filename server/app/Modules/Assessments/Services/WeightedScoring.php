<?php

namespace App\Modules\Assessments\Services;

use App\Modules\Assessments\Models\Assessment;

class WeightedScoring
{
    public function score(Assessment $assessment, array $answers): array
    {
        $sum = 0.0;
        $weight = 0.0;
        $sections = [];
        foreach ($assessment->questions as $question) {
            $value = $answers[$question->id] ?? null;
            if ($value === null || ! is_scalar($value) || $question->weight <= 0) {
                continue;
            }
            $config = $question->config_json ?? [];
            $label = is_bool($value) ? ($value ? 'true' : 'false') : (string) $value;
            $score = $config['scores'][$label] ?? null;
            if ($score === null && $question->question_type === 'rating_scale' && is_numeric($value)) {
                $score = 100 * ($value - 1) / max(1, ($config['max_rating'] ?? 5) - 1);
            }
            if ($score === null && $question->question_type === 'linear_scale' && is_numeric($value)) {
                $min = $config['min'] ?? 0;
                $max = $config['max'] ?? 10;
                $score = 100 * ($value - $min) / max(1, $max - $min);
            }
            if (! is_numeric($score) || $score < 0 || $score > 100) {
                continue;
            }
            $w = $question->weight;
            $sum += $score * $w;
            $weight += $w;
            $sections[$question->section_id] ??= ['sum' => 0, 'weight' => 0];
            $sections[$question->section_id]['sum'] += $score * $w;
            $sections[$question->section_id]['weight'] += $w;
        }

        return ['overall' => $weight ? round($sum / $weight, 2) : null,
            'sections' => array_map(fn ($s) => round($s['sum'] / $s['weight'], 2), $sections)];
    }
}
