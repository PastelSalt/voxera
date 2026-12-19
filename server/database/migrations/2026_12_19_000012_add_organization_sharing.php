<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('templates', function (Blueprint $t) {
            $t->foreignUuid('organization_id')->nullable()->constrained()->nullOnDelete();
        });
        Schema::table('organization_members', function (Blueprint $t) {
            $t->string('status', 24)->default('active');
            $t->timestampTz('joined_at')->nullable();
            $t->index(['organization_id', 'org_role', 'status']);
        });
        Schema::table('frameworks', function (Blueprint $t) {
            $t->foreignUuid('organization_id')->nullable()->constrained()->nullOnDelete();
            $t->string('version', 32)->default('1.0');
            $t->text('disclaimer_notice')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('frameworks', function (Blueprint $t) {
            $t->dropConstrainedForeignId('organization_id');
            $t->dropColumn(['version', 'disclaimer_notice']);
        });
        Schema::table('organization_members', function (Blueprint $t) {
            $t->dropIndex(['organization_id', 'org_role', 'status']);
            $t->dropColumn(['status', 'joined_at']);
        });
        Schema::table('templates', fn (Blueprint $t) => $t->dropConstrainedForeignId('organization_id'));
    }
};
