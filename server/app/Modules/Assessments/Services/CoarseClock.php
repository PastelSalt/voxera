<?php

namespace App\Modules\Assessments\Services;

use Carbon\CarbonInterface;

/** Times written while someone takes part are rounded down, so rows cannot be matched by time. */
class CoarseClock
{
    public static function quarterHour(): CarbonInterface
    {
        $now = now()->copy();

        return $now->setTime($now->hour, intdiv($now->minute, 15) * 15);
    }
}
