<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_encryption_keys', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('key_version');
            $table->string('algorithm', 32)->default('X25519');
            $table->text('public_key_b64');
            $table->string('fingerprint', 64);
            $table->json('encrypted_private_key_blob')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'key_version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_encryption_keys');
    }
};
