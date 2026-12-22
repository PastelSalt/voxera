<?php

namespace App\Modules\Assessments\Services;

use App\Modules\Assessments\Models\Assessment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AnswerValidator
{
    public function validate(Assessment $assessment, array $answers): array
    {
        $questions = $assessment->questions()->get()->keyBy('id');
        $clean = [];
        foreach ($answers as $id => $value) {
            if (! $questions->has($id)) {
                $this->invalid($id);
            }
        }
        foreach ($questions as $id => $q) {
            $rule = $q->visibility_rule ?? [];
            if (isset($rule['question_id'])) {
                $trigger = $clean[$rule['question_id']] ?? null;
                $visible = match ($rule['operator'] ?? 'equals') {
                    'equals' => $trigger === ($rule['value'] ?? null),
                    'not_equals' => $trigger !== ($rule['value'] ?? null),
                    'contains' => is_array($trigger) ? in_array($rule['value'] ?? null, $trigger, true) : (is_string($trigger) && str_contains($trigger, (string) ($rule['value'] ?? ''))),
                    default => false,
                };
                if (! $visible) {
                    if (array_key_exists($id, $answers)) {
                        $this->invalid($id);
                    }

                    continue;
                }
            }
            $value = $answers[$id] ?? null;
            if ($value === null || $value === '' || $value === []) {
                if ($q->required && ! $assessment->configuration->allow_incomplete_submission) {
                    $this->invalid($id);
                }

                continue;
            }
            $c = $q->config_json ?? [];
            $options = $c['options'] ?? [];
            if ($value === QuestionSchema::OPT_OUT && isset($c['opt_out'])) {
                $clean[$id] = $value;

                continue;
            }
            $valid = match ($q->question_type) {
                'multiple_choice', 'dropdown' => is_string($value) && in_array($value, $options, true),
                'multiple_select' => is_array($value) && array_is_list($value) && count(array_filter($value, 'is_string')) === count($value) && count($value) === count(array_unique($value, SORT_REGULAR))
                    && count($value) >= ($c['min_select'] ?? 1) && count($value) <= ($c['max_select'] ?? count($options))
                    && count(array_diff($value, $options)) === 0,
                'ranking' => is_array($value) && array_is_list($value) && count(array_filter($value, 'is_string')) === count($value) && count($value) === count($options)
                    && count(array_unique($value, SORT_REGULAR)) === count($options) && count(array_diff($value, $options)) === 0,
                'short_answer', 'long_answer' => $this->validText($value, $c, $q->question_type === 'short_answer' ? 500 : 10000),
                'true_false', 'checkbox' => is_bool($value) && ($q->question_type !== 'checkbox' || ! $q->required || $value),
                'yes_no_na' => in_array($value, ['yes', 'no', 'na'], true),
                'rating_scale' => is_int($value) && $value >= 1 && $value <= ($c['max_rating'] ?? 5),
                'likert_scale' => is_string($value) && in_array($value, $c['scale_points'] ?? $options, true),
                'linear_scale' => is_int($value) && $value >= ($c['min'] ?? 0) && $value <= ($c['max'] ?? 10),
                'date' => $this->validDate($value, $c),
                'file_attachment' => $this->claimAttachments($assessment, $value, $c),
                'number' => $this->validNumber($value, $c),
                'time' => is_string($value) && preg_match('/^([01]\d|2[0-3]):[0-5]\d\z/', $value) === 1,
                'matrix' => $this->validGrid($value, $c, $q->required && ! $assessment->configuration->allow_incomplete_submission),
                default => false,
            };
            if (! $valid) {
                $this->invalid($id);
            }
            $clean[$id] = $value;
        }

        return $clean;
    }

    private function validText(mixed $value, array $config, int $limit): bool
    {
        if (! is_string($value)) {
            return false;
        }
        $length = mb_strlen(trim($value));
        if ($length < ($config['min_length'] ?? 1) || $length > min($limit, $config['max_length'] ?? $limit)) {
            return false;
        }

        return match ($config['pattern_preset'] ?? null) {
            null => true, 'email' => filter_var($value, FILTER_VALIDATE_EMAIL) !== false,
            'number' => is_numeric($value), default => false,
        };
    }

    private function validDate(mixed $value, array $config): bool
    {
        if (! is_string($value) || ! preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m) || ! checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
            return false;
        }

        return (! isset($config['min_date']) || $value >= $config['min_date']) && (! isset($config['max_date']) || $value <= $config['max_date']);
    }

    private function validNumber(mixed $value, array $config): bool
    {
        // Text that looks like a number is refused, so every stored answer can be added up.
        if (! (is_int($value) || is_float($value)) || ! is_finite($value) || abs($value) > 1e15) {
            return false;
        }

        return (! isset($config['min']) || $value >= $config['min']) && (! isset($config['max']) || $value <= $config['max'])
            && (empty($config['integer']) || floor($value) == $value);
    }

    /** A grid answer is one chosen column for each answered row. */
    private function validGrid(mixed $value, array $config, bool $everyRow): bool
    {
        if (! is_array($value)) {
            return false;
        }
        $rows = $config['rows'] ?? [];
        $columns = $config['columns'] ?? [];
        if (isset($config['opt_out'])) {
            $columns[] = QuestionSchema::OPT_OUT;
        }
        foreach ($value as $row => $column) {
            if (! in_array((string) $row, $rows, true) || ! in_array($column, $columns, true)) {
                return false;
            }
        }

        return ! $everyRow || count($value) === count($rows);
    }

    private function claimAttachments(Assessment $assessment, mixed $value, array $config): bool
    {
        if (! is_array($value) || ! array_is_list($value) || count($value) > min(5, $config['max_files'] ?? 1)) {
            return false;
        }
        foreach ($value as $id) {
            if (! is_string($id) || ! Str::isUuid($id)) {
                return false;
            }
            $file = DB::table('response_attachments')->where('id', $id)->where('assessment_id', $assessment->id)->lockForUpdate()->first();
            if (! $file || ! $file->expires_at || now()->gte($file->expires_at) || $file->size_bytes > min(config('voxera.attachment_max_bytes'), ($config['max_mb'] ?? 10) * 1048576)) {
                return false;
            }
            $categories = $config['mime_categories'] ?? ['image', 'pdf'];
            if (! in_array(str_starts_with($file->mime_type, 'image/') ? 'image' : 'pdf', $categories, true)) {
                return false;
            }
            DB::table('response_attachments')->where('id', $id)->update(['expires_at' => null]);
        }

        return true;
    }

    private function invalid(string|int $id): never
    {
        throw ValidationException::withMessages(['answers.'.$id => 'The answer is invalid or missing.']);
    }
}
