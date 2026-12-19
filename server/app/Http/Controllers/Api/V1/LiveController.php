<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\BroadcastLiveSnapshot;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\ResultPrivacy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class LiveController extends Controller
{
    private function event(Request $request, string $id)
    {
        $event = DB::table('events')->where('id', $id)->first();
        abort_unless($event, 404);
        abort_unless($event->creator_id == $request->user()->id, 403);

        return $event;
    }

    private function session(Request $request, string $id)
    {
        $session = DB::table('live_sessions')->where('id', $id)->first();
        abort_unless($session, 404);
        $assessment = Assessment::findOrFail($session->assessment_id);
        abort_unless($assessment->creator_id == $request->user()->id, 403);

        return $session;
    }

    public function events(Request $request)
    {
        return response()->json(DB::table('events')->where('creator_id', $request->user()->id)->orderByDesc('created_at')->paginate(20));
    }

    private function eventData(Request $request, bool $create): array
    {
        $data = $request->validate(['title' => [$create ? 'required' : 'sometimes', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:10000'], 'starts_at' => ['nullable', 'date'], 'ends_at' => ['nullable', 'date']]);
        if (! empty($data['starts_at']) && ! empty($data['ends_at'])) {
            abort_if(strtotime($data['ends_at']) <= strtotime($data['starts_at']), 422);
        }

        return $data;
    }

    public function store(Request $request)
    {
        $data = $this->eventData($request, true);
        $id = (string) Str::uuid();
        DB::table('events')->insert($data + ['id' => $id, 'creator_id' => $request->user()->id,
            'slug' => Str::limit(Str::slug($data['title']) ?: 'event', 75, '').'-'.Str::lower(Str::random(16)), 'created_at' => now(), 'updated_at' => now()]);

        return response()->json($this->event($request, $id), 201);
    }

    public function show(Request $request, string $id)
    {
        return response()->json($this->event($request, $id));
    }

    public function update(Request $request, string $id)
    {
        $this->event($request, $id);
        DB::table('events')->where('id', $id)->update($this->eventData($request, false) + ['updated_at' => now()]);

        return $this->show($request, $id);
    }

    public function sessions(Request $request, string $id)
    {
        $this->event($request, $id);

        return response()->json(DB::table('live_sessions')->where('event_id', $id)->orderBy('created_at')->get());
    }

    public function createSession(Request $request, string $id)
    {
        $this->event($request, $id);
        $data = $request->validate(['assessment_id' => ['required', 'uuid'], 'title' => ['required', 'string', 'max:200'],
            'speaker_or_track' => ['nullable', 'string', 'max:160'], 'timer_seconds' => ['nullable', 'integer', 'min:1', 'max:86400']]);
        $assessment = Assessment::findOrFail($data['assessment_id']);
        abort_unless($assessment->creator_id == $request->user()->id && $assessment->execution_mode === 'live', 403);
        abort_if(DB::table('live_sessions')->where('assessment_id', $assessment->id)->exists(), 409);
        $alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $code = '';
            for ($i = 0; $i < 6; $i++) {
                $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
            }
            if (! DB::table('live_sessions')->where('code', $code)->exists()) {
                break;
            }
        }
        abort_if(DB::table('live_sessions')->where('code', $code)->exists(), 409);
        $sid = (string) Str::uuid();
        DB::table('live_sessions')->insert($data + ['id' => $sid, 'event_id' => $id, 'code' => $code,
            'status' => 'waiting', 'created_at' => now(), 'updated_at' => now()]);

        return response()->json($this->session($request, $sid), 201);
    }

    public function activate(Request $request, string $id, AssessmentController $controller)
    {
        $this->session($request, $id);
        $data = $request->validate(['timer_seconds' => ['nullable', 'integer', 'min:1', 'max:86400']]);

        return DB::transaction(function () use ($request, $id, $data, $controller) {
            $session = DB::table('live_sessions')->where('id', $id)->lockForUpdate()->first();
            abort_unless(in_array($session->status, ['waiting', 'paused'], true), 409);
            $assessment = Assessment::findOrFail($session->assessment_id);
            if ($assessment->status === 'draft') {
                $published = $controller->publish($request, $assessment->id)->getData();
                abort_unless($published->status === 'published', 409);
            } else {
                abort_unless($assessment->status === 'published', 409);
            }
            $seconds = $data['timer_seconds'] ?? $session->timer_seconds;
            DB::table('live_sessions')->where('id', $id)->update(['status' => 'active', 'timer_seconds' => $seconds,
                'timer_ends_at' => $seconds ? now()->addSeconds($seconds) : null, 'updated_at' => now()]);
            BroadcastLiveSnapshot::schedule($id);

            return response()->json($this->session($request, $id));
        });
    }

    public function close(Request $request, string $id)
    {
        $this->session($request, $id);
        $count = DB::table('live_sessions')->where('id', $id)->whereIn('status', ['active', 'paused', 'waiting'])
            ->update(['status' => 'closed', 'timer_ends_at' => null, 'updated_at' => now()]);
        abort_unless($count, 409);
        BroadcastLiveSnapshot::schedule($id);

        return response()->json($this->session($request, $id));
    }

    public function state(Request $request, string $id, ResultPrivacy $privacy)
    {
        $session = $this->session($request, $id);
        $summary = $privacy->summary(Assessment::findOrFail($session->assessment_id));
        $body = ['session' => $session, 'results' => $summary];
        $etag = '"'.hash('sha256', json_encode($body, JSON_THROW_ON_ERROR)).'"';
        if ($request->header('If-None-Match') === $etag) {
            return response()->noContent(304)->header('ETag', $etag);
        }

        return response()->json($body)->header('ETag', $etag)->header('Cache-Control', 'private, no-cache');
    }

    public function publicEvent(string $slug)
    {
        $event = DB::table('events')->where('slug', $slug)->first();
        abort_unless($event, 404);
        $sessions = DB::table('live_sessions')->where('event_id', $event->id)
            ->select(['title', 'speaker_or_track', 'status', 'code'])->get()->map(function ($s) {
                if ($s->status !== 'active') {
                    unset($s->code);
                }

                return $s;
            });

        return response()->json(['title' => $event->title, 'description' => $event->description,
            'starts_at' => $event->starts_at, 'ends_at' => $event->ends_at, 'sessions' => $sessions]);
    }

    private function active(string $code)
    {
        $session = DB::table('live_sessions')->where('code', strtoupper($code))->first();
        abort_unless($session, 404);
        abort_if($session->status !== 'active' || ($session->timer_ends_at && now()->gte($session->timer_ends_at)), 409);

        return $session;
    }

    public function publicSession(string $code, PublicAssessmentController $controller)
    {
        $session = $this->active($code);

        return $controller->show(Assessment::findOrFail($session->assessment_id)->slug, true);
    }

    public function submit(Request $request, string $code, PublicAssessmentController $controller)
    {
        return DB::transaction(function () use ($request, $code, $controller) {
            DB::table('live_sessions')->where('code', strtoupper($code))->lockForUpdate()->first();
            $session = $this->active($code);

            return $controller->submit($request, Assessment::findOrFail($session->assessment_id)->slug, $session->id);
        });
    }
}
