<?php

namespace App\Modules\Assessments\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class AssessmentSection extends Model
{
    use HasUuids;

    protected $guarded = [];

    public function questions()
    {
        return $this->hasMany(AssessmentQuestion::class, 'section_id')->orderBy('display_order');
    }
}
