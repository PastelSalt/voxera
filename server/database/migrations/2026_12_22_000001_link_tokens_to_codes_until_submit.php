<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Open tokens from before this change cannot be tied to a code, and last 30 minutes at most.
        DB::table('unlinked_submission_tokens')->delete();
        Schema::table('unlinked_submission_tokens', function (Blueprint $t) {
            // Removed with the token row at submit; it is never copied to a response.
            $t->foreignUuid('invitation_credential_id')->nullable()->constrained('invitation_credentials')->cascadeOnDelete();
        });
        // Remove the times that show when a named person took part.
        DB::table('invitation_credentials')->where('status', 'redeemed')->update(['updated_at' => DB::raw('created_at')]);
        DB::table('assessment_memberships')->where('status', 'submitted')->update(['updated_at' => DB::raw('created_at')]);
        Schema::table('unlinked_submission_tokens', fn (Blueprint $t) => $t->dropColumn('consumed_at'));
        Schema::table('invitation_credentials', fn (Blueprint $t) => $t->dropColumn('redeemed_at'));
        Schema::table('assessment_memberships', fn (Blueprint $t) => $t->dropColumn('submitted_bucket_at'));
    }

    public function down(): void
    {
        Schema::table('assessment_memberships', fn (Blueprint $t) => $t->timestampTz('submitted_bucket_at')->nullable());
        Schema::table('invitation_credentials', fn (Blueprint $t) => $t->timestampTz('redeemed_at')->nullable());
        Schema::table('unlinked_submission_tokens', fn (Blueprint $t) => $t->timestampTz('consumed_at')->nullable());
        Schema::table('unlinked_submission_tokens', fn (Blueprint $t) => $t->dropConstrainedForeignId('invitation_credential_id'));
    }
};
