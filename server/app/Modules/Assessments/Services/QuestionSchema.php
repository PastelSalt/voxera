<?php

namespace App\Modules\Assessments\Services;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class QuestionSchema
{
    public const TYPES = ['multiple_choice', 'multiple_select', 'short_answer', 'long_answer', 'true_false', 'yes_no_na', 'rating_scale', 'likert_scale', 'linear_scale', 'dropdown', 'checkbox', 'date', 'ranking', 'file_attachment', 'number', 'time', 'matrix'];

    /** The stored answer of someone who says they do not know, or prefer not to say. */
    public const OPT_OUT = '__opt_out__';

    /** `opt_out` on a question offers that answer under one of these labels. */
    public const OPT_OUT_LABELS = ['dont_know' => "I don't know", 'prefer_not' => 'I prefer not to answer'];

    /** What the lowest and highest answers of a scale mean, shown beside them. */
    private const END_LABELS = ['low_label' => ['sometimes', 'string', 'max:60'], 'high_label' => ['sometimes', 'string', 'max:60']];

    public function validateSections(array $sections): void
    {
        Validator::make(['sections' => $sections], [
            'sections' => ['array', 'max:50'], 'sections.*.title' => ['required', 'string', 'max:200'],
            'sections.*.description' => ['nullable', 'string', 'max:10000'], 'sections.*.questions' => ['sometimes', 'array', 'max:200'],
            'sections.*.questions.*.id' => ['sometimes', 'string', 'max:64', 'distinct'],
            'sections.*.questions.*.title' => ['required', 'string', 'max:500'],
            'sections.*.questions.*.question_type' => ['required', 'string'],
            'sections.*.questions.*.config_json' => ['nullable', 'array'],
            'sections.*.questions.*.visibility_rule' => ['nullable', 'array'],
            'sections.*.questions.*.weight' => ['sometimes', 'numeric', 'min:0', 'max:100'],
        ])->validate();
        if (array_sum(array_map(fn ($s) => count($s['questions'] ?? []), $sections)) > 200) {
            throw ValidationException::withMessages(['sections' => 'An assessment may contain at most 200 questions.']);
        }
        $seen = [];
        foreach ($sections as $si => $section) {
            foreach ($section['questions'] ?? [] as $qi => $question) {
                $path = "sections.$si.questions.$qi";
                if (! in_array($question['question_type'] ?? '', self::TYPES, true)) {
                    throw ValidationException::withMessages(["$path.question_type" => 'Unsupported question type.']);
                }
                $config = $question['config_json'] ?? [];
                if (isset($config['scores'])) {
                    if (! is_array($config['scores'])) {
                        throw ValidationException::withMessages(["$path.config_json" => 'Invalid score mapping.']);
                    }
                    foreach ($config['scores'] as $score) {
                        if (! is_numeric($score) || $score < 0 || $score > 100) {
                            throw ValidationException::withMessages(["$path.config_json" => 'Scores must be between 0 and 100.']);
                        }
                    }
                }
                $rules = match ($question['question_type']) {
                    'multiple_choice', 'multiple_select', 'dropdown', 'ranking' => [
                        'options' => ['required', 'array', 'min:2', 'max:'.($question['question_type'] === 'ranking' ? 20 : 100)],
                        'options.*' => ['required', 'string', 'max:500', 'distinct'],
                        'min_select' => ['sometimes', 'integer', 'min:1'], 'max_select' => ['sometimes', 'integer', 'min:1'],
                    ],
                    'short_answer', 'long_answer' => ['min_length' => ['sometimes', 'integer', 'min:0', 'max:'.($question['question_type'] === 'short_answer' ? 500 : 10000)],
                        'max_length' => ['sometimes', 'integer', 'min:1', 'max:'.($question['question_type'] === 'short_answer' ? 500 : 10000)],
                        'pattern_preset' => ['sometimes', Rule::in(['email', 'number'])]],
                    'rating_scale' => ['max_rating' => ['sometimes', 'integer', 'min:3', 'max:10']] + self::END_LABELS,
                    'likert_scale' => ['scale_points' => ['required', 'array', 'min:3', 'max:7'], 'scale_points.*' => ['required', 'string', 'distinct', 'max:200']],
                    'linear_scale' => ['min' => ['sometimes', 'integer'], 'max' => ['sometimes', 'integer']] + self::END_LABELS,
                    'date' => ['min_date' => ['sometimes', 'date_format:Y-m-d'], 'max_date' => ['sometimes', 'date_format:Y-m-d']],
                    'file_attachment' => ['max_mb' => ['sometimes', 'integer', 'min:1', 'max:'.intdiv(config('voxera.attachment_max_bytes'), 1048576)], 'max_files' => ['sometimes', 'integer', 'min:1', 'max:5'],
                        'mime_categories' => ['sometimes', 'array', 'min:1'], 'mime_categories.*' => [Rule::in(['image', 'pdf'])]],
                    'number' => ['min' => ['sometimes', 'numeric'], 'max' => ['sometimes', 'numeric'], 'integer' => ['sometimes', 'boolean']],
                    'matrix' => [
                        'rows' => ['required', 'array', 'min:1', 'max:20'], 'rows.*' => ['required', 'string', 'max:200', 'distinct'],
                        'columns' => ['required', 'array', 'min:2', 'max:10'], 'columns.*' => ['required', 'string', 'max:200', 'distinct'],
                    ],
                    default => [],
                };
                $rules['opt_out'] = ['sometimes', Rule::in(array_keys(self::OPT_OUT_LABELS))];
                if (isset($config['opt_out']) && in_array($question['question_type'], ['checkbox', 'file_attachment'], true)) {
                    throw ValidationException::withMessages(["$path.config_json.opt_out" => 'This type of question cannot be declined.']);
                }
                foreach (['options', 'scale_points', 'columns'] as $choices) {
                    if (in_array(self::OPT_OUT, (array) ($config[$choices] ?? []), true)) {
                        throw ValidationException::withMessages(["$path.config_json.$choices" => 'That choice is reserved.']);
                    }
                }
                if (Validator::make($config, $rules)->fails()) {
                    throw ValidationException::withMessages(["$path.config_json" => 'Invalid question configuration.']);
                }
                if (($question['question_type'] === 'short_answer' || $question['question_type'] === 'long_answer')
                    && isset($config['min_length'], $config['max_length']) && $config['min_length'] > $config['max_length']) {
                    throw ValidationException::withMessages(["$path.config_json" => 'Invalid text length bounds.']);
                }
                if ($question['question_type'] === 'date' && isset($config['min_date'], $config['max_date']) && $config['min_date'] > $config['max_date']) {
                    throw ValidationException::withMessages(["$path.config_json" => 'Invalid date bounds.']);
                }
                if ($question['question_type'] === 'number' && isset($config['min'], $config['max']) && $config['min'] > $config['max']) {
                    throw ValidationException::withMessages(["$path.config_json" => 'Invalid number bounds.']);
                }
                if ($question['question_type'] === 'linear_scale' && (($config['max'] ?? 10) <= ($config['min'] ?? 0) || ($config['max'] ?? 10) - ($config['min'] ?? 0) > 20)) {
                    throw ValidationException::withMessages(["$path.config_json" => 'Scale span must be between 1 and 20.']);
                }
                if ($question['question_type'] === 'multiple_select' && (($config['max_select'] ?? count($config['options'])) > count($config['options']) ||
                    ($config['min_select'] ?? 1) > ($config['max_select'] ?? count($config['options'])))) {
                    throw ValidationException::withMessages(["$path.config_json" => 'Invalid selection bounds.']);
                }
                if (in_array($question['question_type'], ['multiple_choice', 'multiple_select', 'dropdown', 'ranking'], true)) {
                    $options = $question['config_json']['options'] ?? [];
                    if (! is_array($options) || count(array_unique(array_filter($options, fn ($v) => is_string($v) && trim($v) !== ''))) < 2 || count($options) > 100) {
                        throw ValidationException::withMessages(["$path.config_json.options" => 'Provide at least two unique options.']);
                    }
                }
                $trigger = $question['visibility_rule']['question_id'] ?? null;
                if ($trigger !== null && ! is_string($trigger)) {
                    throw ValidationException::withMessages(["$path.visibility_rule" => 'Invalid trigger.']);
                }
                if (isset($question['visibility_rule']['operator']) && ! in_array($question['visibility_rule']['operator'], ['equals', 'not_equals', 'contains'], true)) {
                    throw ValidationException::withMessages(["$path.visibility_rule" => 'Invalid operator.']);
                }
                if ($trigger && ! isset($seen[$trigger])) {
                    throw ValidationException::withMessages(["$path.visibility_rule" => 'Visibility must reference an earlier question.']);
                }
                if (! empty($question['id'])) {
                    $seen[$question['id']] = true;
                }
            }
        }
    }
}
