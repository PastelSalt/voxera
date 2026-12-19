<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Modules\Assessments\Models\Assessment;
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
        $request->validate(['file' => ['required', 'file', 'max:10240']]);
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
        abort_unless(Storage::disk('local')->put($path, $bytes), 503);
        try {
            DB::table('response_attachments')->insert(['id' => $id, 'assessment_id' => $item->id, 'storage_key' => $path,
                'original_filename' => Str::limit(basename(str_replace('\\', '/', $file->getClientOriginalName())), 255, ''),
                'mime_type' => $mime, 'size_bytes' => strlen($bytes), 'sha256' => hash('sha256', $bytes),
                'exif_stripped' => $stripped, 'expires_at' => now()->addDay(), 'created_at' => now()]);
        } catch (\Throwable $error) {
            Storage::disk('local')->delete($path);
            throw $error;
        }

        return response()->json(['attachment_id' => $id, 'filename' => basename($file->getClientOriginalName()), 'size_bytes' => strlen($bytes)], 201);
    }
}
