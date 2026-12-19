<?php

namespace App\Modules\Assessments\Services;

use Illuminate\Validation\ValidationException;

class TemplateSnapshot
{
    public function clean(array $snapshot, QuestionSchema $schema): array
    {
        if (($snapshot['schema_version'] ?? null) !== 1 || array_diff(array_keys($snapshot), ['schema_version', 'sections'])
            || ! isset($snapshot['sections']) || ! is_array($snapshot['sections'])
            || strlen(json_encode($snapshot, JSON_THROW_ON_ERROR)) > 524288) {
            throw ValidationException::withMessages(['snapshot_json' => 'Unsupported or oversized template snapshot.']);
        }
        $snapshot = $this->sanitize($snapshot);
        foreach ($snapshot['sections'] as $section) {
            if (! is_array($section) || array_diff(array_keys($section), ['title', 'description', 'questions'])) {
                throw ValidationException::withMessages(['snapshot_json' => 'Unknown section fields.']);
            }
            if (isset($section['questions']) && ! is_array($section['questions'])) {
                throw ValidationException::withMessages(['snapshot_json' => 'Invalid question list.']);
            }
            foreach ($section['questions'] ?? [] as $question) {
                if (! is_array($question) || array_diff(array_keys($question), ['id', 'title', 'question_type', 'required', 'config_json', 'visibility_rule', 'weight'])) {
                    throw ValidationException::withMessages(['snapshot_json' => 'Unknown question fields.']);
                }
            }
        }
        $schema->validateSections($snapshot['sections']);

        return $snapshot;
    }

    private function sanitize(mixed $value, int $depth = 0): mixed
    {
        if ($depth > 10) {
            throw ValidationException::withMessages(['snapshot_json' => 'Snapshot nesting is too deep.']);
        }
        if (is_array($value)) {
            return array_map(fn ($v) => $this->sanitize($v, $depth + 1), $value);
        }
        if (is_string($value)) {
            return trim(strip_tags(preg_replace('/<script\b[^>]*>.*?<\/script>/is', '', $value)));
        }

        return $value;
    }
}
