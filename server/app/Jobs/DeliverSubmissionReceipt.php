<?php

namespace App\Jobs;

use App\Modules\Assessments\Services\CoarseClock;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

class DeliverSubmissionReceipt implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public array $backoff = [30, 120, 600, 1800];

    public int $timeout = 30;

    public function __construct(public string $recordId) {}

    public function handle(): void
    {
        $record = DB::table('receipt_delivery_records')->where('id', $this->recordId)->first();
        if (! $record || $record->status !== 'queued' || now()->gte($record->purge_after) || ! $record->recipient_email_encrypted) {
            return;
        }
        $email = Crypt::decryptString($record->recipient_email_encrypted);
        Mail::raw('Your submission reference is '.$record->reference_code.'.', function ($message) use ($email) {
            $message->to($email)->subject('Your Voxera submission receipt');
        });
        DB::table('receipt_delivery_records')->where('id', $this->recordId)->update([
            'status' => 'sent', 'sent_at' => CoarseClock::quarterHour(), 'recipient_email_encrypted' => null]);
    }
}
