<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\Support\BuildsAssessments;
use Tests\TestCase;

class ScaleLabelTest extends TestCase
{
    use BuildsAssessments, RefreshDatabase;

    private function save(string $id, string $type, array $config): TestResponse
    {
        return $this->putJson("/api/v1/assessments/$id/sections", ['version' => 2, 'sections' => [['title' => 'Section', 'questions' => [
            ['title' => 'How was it?', 'question_type' => $type, 'required' => true, 'config_json' => $config],
        ]]]]);
    }

    private function draft(): string
    {
        $id = $this->postJson('/api/v1/assessments', ['title' => 'Labels', 'participation_mode' => 'fully_anonymous'])->assertCreated()->json('id');
        $this->patchJson("/api/v1/assessments/$id", ['version' => 1, 'configuration' => $this->about()])->assertOk();

        return $id;
    }

    public function test_participants_get_the_names_of_the_ends_of_a_scale(): void
    {
        $this->creator();
        $id = $this->draft();
        $this->save($id, 'rating_scale', ['max_rating' => 5, 'low_label' => 'Not at all', 'high_label' => 'Completely'])->assertOk();
        $slug = $this->postJson("/api/v1/assessments/$id/publish")->assertOk()->json('slug');

        $this->getJson("/api/v1/public/assessments/$slug")->assertOk()
            ->assertJsonPath('sections.0.questions.0.config_json.low_label', 'Not at all')
            ->assertJsonPath('sections.0.questions.0.config_json.high_label', 'Completely');
    }

    public function test_an_end_name_is_a_short_line_of_text(): void
    {
        $this->creator();
        $id = $this->draft();

        foreach (['rating_scale', 'linear_scale'] as $type) {
            $this->save($id, $type, ['low_label' => str_repeat('a', 61)])->assertUnprocessable();
            $this->save($id, $type, ['high_label' => ['not', 'text']])->assertUnprocessable();
        }
    }
}
