<?php

namespace App\Modules\Assessments\Services;

use Illuminate\Support\Facades\DB;

class OrganizationSafety
{
    // Call inside a transaction before suspending or deleting a user.
    public function ensureCanDeactivate(int $userId): void
    {
        $orgs = DB::table('organization_members')->where('user_id', $userId)->where('org_role', 'org_admin')
            ->where('status', 'active')->orderBy('organization_id')->pluck('organization_id');
        foreach ($orgs as $id) {
            DB::table('organizations')->where('id', $id)->lockForUpdate()->first();
            $admins = DB::table('organization_members')->join('users', 'users.id', '=', 'organization_members.user_id')
                ->where('organization_id', $id)->where('org_role', 'org_admin')->where('organization_members.status', 'active')
                ->where('users.status', 'active')->whereNull('users.deleted_at')->count();
            abort_if($admins <= 1, 409, 'An organization must retain an active administrator.');
        }
    }
}
