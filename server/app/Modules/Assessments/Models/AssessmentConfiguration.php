<?php

namespace App\Modules\Assessments\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class AssessmentConfiguration extends Model
{
    use HasUuids;

    public $timestamps = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['e2ee_enabled' => 'boolean', 'allow_email_receipt' => 'boolean', 'allow_incomplete_submission' => 'boolean', 'scoring_enabled' => 'boolean', 'settings_json' => 'array', 'encryption_key_version' => 'integer'];
    }
}
