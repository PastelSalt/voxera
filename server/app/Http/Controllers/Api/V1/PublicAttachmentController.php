<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\CoarseClock;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class PublicAttachmentController extends Controller
{
    public function store(Request $request, string $slug)
    {
        $item = Assessment::where('slug', $slug)->firstOrFail();
        abort_if($item->status !== 'published' || $item->configuration->e2ee_enabled || $item->starts_at?->isFuture() || $item->ends_at?->isPast(), 409);
        abort_unless($item->questions()->where('question_type', 'file_attachment')->exists(), 422);
        if ($item->requiresCredential()) {
            // Checked, not used up: the same token is still needed to submit.
            $token = $request->attributes->get('submission_token');
            abort_unless($token && DB::table('unlinked_submission_tokens')->where('assessment_id', $item->id)
                ->where('token_hash', ParticipationController::credentialHash($token))->where('expires_at', '>', now())->exists(), 401);
        }
        $request->validate(['file' => ['required', 'file', 'max:'.intdiv(config('voxera.attachment_max_bytes'), 1024)]]);
        $file = $request->file('file');
        $bytes = file_get_contents($file->getRealPath());
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
        abort_unless(in_array($mime, ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'], true), 415);
        $stripped = false;
        if (str_starts_with($mime, 'image/')) {
            abort_unless(function_exists('imagecreatefromstring'), 503, 'Image processing is unavailable.');
            $size = @getimagesizefromstring($bytes);
            abort_unless($size && $size[0] * $size[1] <= 16000000, 422);
            $image = @imagecreatefromstring($bytes);
            abort_unless($image, 422);
            if ($mime === 'image/jpeg') {
                $image = $this->upright($image, $bytes);
            } else {
                // Without these, transparent areas come out black.
                imagepalettetotruecolor($image);
                imagealphablending($image, false);
                imagesavealpha($image, true);
            }
            ob_start();
            $ok = match ($mime) {
                'image/jpeg' => imagejpeg($image, null, 90),
                'image/png' => imagepng($image),
                'image/webp' => function_exists('imagewebp') && imagewebp($image),
            };
            $bytes = ob_get_clean();
            abort_unless($ok && is_string($bytes) && $bytes !== '', 422);
            $stripped = true;
        }
        $id = (string) Str::uuid();
        $path = 'attachments/'.$id;
        // The uploaded name often holds the participant's own, so it is replaced.
        $name = 'file-'.Str::lower(Str::random(8)).'.'.['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'application/pdf' => 'pdf'][$mime];
        DB::transaction(function () use ($item, $id, $path, $name, $mime, $bytes, $stripped) {
            Assessment::whereKey($item->id)->lockForUpdate()->firstOrFail();
            $used = (int) DB::table('response_attachments')->where('assessment_id', $item->id)->sum('size_bytes');
            abort_if($used + strlen($bytes) > config('voxera.attachment_quota_bytes'), 409);
            abort_unless(Storage::disk(config('voxera.disk'))->put($path, $bytes), 503);
            $now = CoarseClock::quarterHour();
            try {
                DB::table('response_attachments')->insert(['id' => $id, 'assessment_id' => $item->id, 'storage_key' => $path,
                    'original_filename' => $name, 'mime_type' => $mime, 'size_bytes' => strlen($bytes), 'sha256' => hash('sha256', $bytes),
                    'exif_stripped' => $stripped, 'expires_at' => $now->copy()->addDay(), 'created_at' => $now]);
            } catch (\Throwable $error) {
                Storage::disk(config('voxera.disk'))->delete($path);
                throw $error;
            }
        });

        return response()->json(['attachment_id' => $id, 'filename' => $name, 'size_bytes' => strlen($bytes)], 201);
    }

    /** Turns the pixels as the camera's EXIF note says, because re-encoding drops the note. */
    private function upright(\GdImage $image, string $bytes): \GdImage
    {
        if (! function_exists('exif_read_data')) {
            return $image;
        }
        $orientation = (int) (@exif_read_data('data://image/jpeg;base64,'.base64_encode($bytes))['Orientation'] ?? 1);
        if (in_array($orientation, [2, 4, 5, 7], true)) {
            imageflip($image, $orientation === 4 ? IMG_FLIP_VERTICAL : IMG_FLIP_HORIZONTAL);
        }
        $angle = match ($orientation) {
            3 => 180,
            6, 7 => 270,
            5, 8 => 90,
            default => 0,
        };

        return $angle ? imagerotate($image, $angle, 0) : $image;
    }
}
