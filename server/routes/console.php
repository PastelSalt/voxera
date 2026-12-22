<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Schedule::command('voxera:maintain')->everyMinute()->withoutOverlapping();
// Failed jobs hold job details; they are kept a week for the operator.
Schedule::command('queue:prune-failed --hours=168')->daily();

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
