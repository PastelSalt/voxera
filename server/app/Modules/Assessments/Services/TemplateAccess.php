<?php

namespace App\Modules\Assessments\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class TemplateAccess
{
    public function orgRole(User $user, ?string $organization): ?string
    {
        if (! $organization) {
            return null;
        }

        return DB::table('organization_members')->where('organization_id', $organization)
            ->where('user_id', $user->id)->where('status', 'active')->value('org_role');
    }

    public function view(User $user, object $template): bool
    {
        return match ($template->scope) {
            'global' => true,
            'organization' => $this->orgRole($user, $template->organization_id) !== null,
            default => $template->creator_id == $user->id,
        };
    }

    public function edit(User $user, object $template): bool
    {
        if ($template->scope === 'global') {
            return $user->role === 'platform_admin';
        }
        if ($template->scope === 'organization') {
            $role = $this->orgRole($user, $template->organization_id);

            return $role === 'org_admin' || ($role === 'creator' && $template->creator_id == $user->id);
        }

        return $template->creator_id == $user->id;
    }
}
