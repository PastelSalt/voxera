<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('response_attachments', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignUuid('assessment_id')->constrained()->cascadeOnDelete();
            $t->string('storage_key');
            $t->string('original_filename');
            $t->string('mime_type', 120);
            $t->unsignedBigInteger('size_bytes');
            $t->string('sha256', 64);
            $t->boolean('exif_stripped');
            $t->timestampTz('expires_at')->nullable()->index();
            $t->timestampTz('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('response_attachments');
    }
};
