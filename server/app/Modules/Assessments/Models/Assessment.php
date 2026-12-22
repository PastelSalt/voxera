<?php

namespace App\Modules\Assessments\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;

class Assessment extends Model
{
    use HasUuids, SoftDeletes;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['starts_at' => 'datetime', 'ends_at' => 'datetime', 'published_at' => 'datetime', 'closed_at' => 'datetime'];
    }

    public function configuration()
    {
        return $this->hasOne(AssessmentConfiguration::class);
    }

    public function sections()
    {
        return $this->hasMany(AssessmentSection::class)->orderBy('display_order');
    }

    public function questions()
    {
        return $this->hasMany(AssessmentQuestion::class)
            ->orderBy(DB::table('assessment_sections')->select('display_order')->whereColumn('assessment_sections.id', 'assessment_questions.section_id'))
            ->orderBy('assessment_questions.display_order');
    }

    /** Invitation codes are needed once any have been issued, and always when membership is tracked. */
    public function requiresCredential(): bool
    {
        return $this->participation_mode !== 'fully_anonymous' || $this->issued_credentials_count > 0;
    }
}
