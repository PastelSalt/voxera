<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;

class LiveSessionSnapshot implements ShouldBroadcastNow
{
    public function __construct(private string $sessionId, private array $snapshot) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('live-session.'.$this->sessionId)];
    }

    public function broadcastAs(): string
    {
        return 'session.snapshot';
    }

    public function broadcastWith(): array
    {
        return $this->snapshot;
    }
}
