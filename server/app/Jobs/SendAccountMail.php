<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

/** Queued, so an unreachable mail service does not fail the request. Encrypted, as the body can hold a link. */
class SendAccountMail implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public array $backoff = [30, 120, 600, 1800];

    public int $timeout = 30;

    public function __construct(public string $to, public string $subject, public string $body) {}

    public function handle(): void
    {
        Mail::raw($this->body, fn ($mail) => $mail->to($this->to)->subject($this->subject));
    }
}
