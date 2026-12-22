<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\Audit;
use App\Modules\Assessments\Services\CreatorShutdown;
use App\Modules\Assessments\Services\OrganizationSafety;
use App\Modules\Assessments\Services\TemplateAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class GovernanceController extends Controller
{
    private function orgAdmin(Request $request, string $id): void
    {
        abort_unless(DB::table('organization_members')->where('organization_id', $id)
            ->where('user_id', $request->user()->id)->where('org_role', 'org_admin')->where('status', 'active')->exists(), 403);
    }

    public function organizations(Request $request)
    {
        return response()->json(DB::table('organizations')->join('organization_members', 'organization_members.organization_id', '=', 'organizations.id')
            ->where('organization_members.user_id', $request->user()->id)->where('organization_members.status', 'active')
            ->orderBy('organizations.name')->get(['organizations.id', 'organizations.name', 'organization_members.org_role']));
    }

    public function createOrganization(Request $request)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:200']]);

        return DB::transaction(function () use ($request, $data) {
            $id = (string) Str::uuid();
            DB::table('organizations')->insert($data + ['id' => $id, 'created_at' => now(), 'updated_at' => now()]);
            DB::table('organization_members')->insert(['id' => (string) Str::uuid(), 'organization_id' => $id,
                'user_id' => $request->user()->id, 'org_role' => 'org_admin', 'status' => 'active', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
            Audit::record($request->user()->id, 'organization.create', $id);

            return response()->json(['id' => $id], 201);
        });
    }

    public function members(Request $request, string $id)
    {
        $this->orgAdmin($request, $id);

        return response()->json(DB::table('organization_members')->join('users', 'users.id', '=', 'organization_members.user_id')
            ->where('organization_id', $id)->select(['organization_members.id', 'user_id', 'users.email', 'users.name', 'org_role', 'organization_members.status'])->paginate(50));
    }

    public function addMember(Request $request, string $id)
    {
        $this->orgAdmin($request, $id);
        $data = $request->validate(['email' => ['required', 'email'], 'org_role' => ['required', Rule::in(['org_admin', 'creator', 'viewer'])]]);
        $user = User::where('email', Str::lower(trim($data['email'])))->where('status', 'active')->firstOrFail();

        return DB::transaction(function () use ($request, $id, $data, $user) {
            DB::table('organizations')->where('id', $id)->lockForUpdate()->first();
            $this->orgAdmin($request, $id);
            abort_if(DB::table('organization_members')->where('organization_id', $id)->where('user_id', $user->id)->exists(), 409);
            $member = (string) Str::uuid();
            DB::table('organization_members')->insert(['id' => $member, 'organization_id' => $id, 'user_id' => $user->id,
                'org_role' => $data['org_role'], 'status' => 'active', 'joined_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
            Audit::record($request->user()->id, 'organization.member.add', $member);

            return response()->json(['id' => $member], 201);
        });
    }

    public function updateMember(Request $request, string $id)
    {
        $this->orgAdmin($request, $id);
        $data = $request->validate(['member_id' => ['required', 'uuid'], 'org_role' => ['sometimes', Rule::in(['org_admin', 'creator', 'viewer'])],
            'status' => ['sometimes', Rule::in(['active', 'revoked'])]]);

        return DB::transaction(function () use ($request, $id, $data) {
            DB::table('organizations')->where('id', $id)->lockForUpdate()->first();
            $this->orgAdmin($request, $id);
            $member = DB::table('organization_members')->where('organization_id', $id)->where('id', $data['member_id'])->first();
            abort_unless($member, 404);
            $role = $data['org_role'] ?? $member->org_role;
            $status = $data['status'] ?? $member->status;
            if ($member->org_role === 'org_admin' && $member->status === 'active' && ($role !== 'org_admin' || $status !== 'active')) {
                $admins = DB::table('organization_members')->join('users', 'users.id', '=', 'organization_members.user_id')
                    ->where('organization_id', $id)->where('org_role', 'org_admin')->where('organization_members.status', 'active')
                    ->where('users.status', 'active')->whereNull('users.deleted_at')->count();
                abort_if($admins <= 1, 409);
            }
            DB::table('organization_members')->where('id', $member->id)->update(['org_role' => $role, 'status' => $status, 'updated_at' => now()]);
            Audit::record($request->user()->id, 'organization.member.role', $member->id);

            return response()->json(['id' => $member->id, 'org_role' => $role, 'status' => $status]);
        });
    }

    public function frameworks(Request $request)
    {
        $orgs = DB::table('organization_members')->where('user_id', $request->user()->id)->where('status', 'active')->pluck('organization_id');

        return response()->json(DB::table('frameworks')->where(fn ($q) => $q->whereNull('organization_id')->orWhereIn('organization_id', $orgs))->orderBy('name')->paginate(50));
    }

    public function saveFramework(Request $request, ?string $id = null)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:200'], 'code' => ['required', 'string', 'max:80'],
            'criteria_json' => ['required', 'array'], 'mappings' => ['nullable', 'array'],
            'organization_id' => ['nullable', 'uuid'], 'version' => ['sometimes', 'string', 'max:32'],
            'disclaimer_notice' => ['nullable', 'string', 'max:2000']]);
        $existing = $id ? DB::table('frameworks')->where('id', $id)->first() : null;
        if ($id) {
            abort_unless($existing, 404);
        }
        $org = $existing ? $existing->organization_id : ($data['organization_id'] ?? null);
        if ($org) {
            $role = app(TemplateAccess::class)->orgRole($request->user(), $org);
            abort_unless($role === 'org_admin' || ($role === 'creator' && (! $existing || $existing->creator_id == $request->user()->id)), 403);
        } else {
            abort_unless($request->user()->role === 'platform_admin', 403);
        }
        if ($existing) {
            unset($data['organization_id']);
        }
        foreach (['criteria_json', 'mappings'] as $field) {
            if (isset($data[$field])) {
                $data[$field] = json_encode($data[$field], JSON_THROW_ON_ERROR);
            }
        }

        return DB::transaction(function () use ($request, $id, $data) {
            abort_if(DB::table('frameworks')->where('code', $data['code'])->when($id, fn ($q) => $q->where('id', '<>', $id))->exists(), 409);
            if ($id) {
                abort_unless(DB::table('frameworks')->where('id', $id)->exists(), 404);
                DB::table('frameworks')->where('id', $id)->update($data + ['updated_at' => now()]);
            } else {
                $id = (string) Str::uuid();
                DB::table('frameworks')->insert($data + ['id' => $id, 'creator_id' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);
            }
            Audit::record($request->user()->id, 'framework.save', $id);

            return response()->json(['id' => $id]);
        });
    }

    public function overview()
    {
        return response()->json(['users' => User::count(), 'assessments' => Assessment::count(),
            'open_abuse_cases' => DB::table('abuse_cases')->where('status', 'open')->count(),
            'queued_jobs' => DB::table('jobs')->count(), 'retention_policy' => 'configured per assessment']);
    }

    public function users()
    {
        return response()->json(User::select(['id', 'name', 'email', 'role', 'status', 'created_at'])->paginate(50));
    }

    public function updateUser(Request $request, string $id)
    {
        $data = $request->validate(['status' => ['required', Rule::in(['active', 'suspended'])], 'reason' => ['required', 'string', 'min:10', 'max:2000']]);
        abort_if($request->user()->id == $id, 409);

        return DB::transaction(function () use ($request, $id, $data) {
            if ($data['status'] === 'suspended') {
                app(OrganizationSafety::class)->ensureCanDeactivate((int) $id);
            }
            $user = User::whereKey($id)->lockForUpdate()->firstOrFail();
            $user->forceFill(['status' => $data['status']])->save();
            if ($data['status'] === 'suspended') {
                $user->tokens()->delete();
                app(CreatorShutdown::class)->close($user->id);
            }
            Audit::record($request->user()->id, 'user.'.$data['status'], (string) $id, $data['reason']);

            return response()->json(['id' => $user->id, 'status' => $user->status]);
        });
    }

    public function reportAbuse(Request $request)
    {
        $data = $request->validate(['assessment_id' => ['required', 'uuid'], 'reason' => ['required', 'string', 'min:10', 'max:2000']]);
        $item = Assessment::findOrFail($data['assessment_id']);
        abort_unless(in_array($item->status, ['published', 'closed'], true), 403);
        $id = (string) Str::uuid();
        DB::table('abuse_cases')->insert($data + ['id' => $id, 'reported_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now()]);

        return response()->json(['id' => $id], 201);
    }

    public function abuse()
    {
        return response()->json(DB::table('abuse_cases')->orderByDesc('created_at')->paginate(50));
    }

    public function resolveAbuse(Request $request)
    {
        $data = $request->validate(['case_id' => ['required', 'uuid'], 'action' => ['required', Rule::in(['dismiss', 'close_assessment', 'suspend_creator'])],
            'resolution_note' => ['required', 'string', 'min:10', 'max:2000']]);

        return DB::transaction(function () use ($request, $data) {
            $case = DB::table('abuse_cases')->where('id', $data['case_id'])->lockForUpdate()->first();
            abort_unless($case, 404);
            abort_unless($case->status === 'open', 409);
            $item = Assessment::withTrashed()->whereKey($case->assessment_id)->lockForUpdate()->firstOrFail();
            if ($data['action'] === 'close_assessment') {
                $item->update(['status' => 'closed', 'closed_at' => now()]);
            }
            if ($data['action'] === 'suspend_creator') {
                abort_if($item->creator_id == $request->user()->id, 409);
                app(OrganizationSafety::class)->ensureCanDeactivate($item->creator_id);
                $user = User::whereKey($item->creator_id)->lockForUpdate()->firstOrFail();
                $user->forceFill(['status' => 'suspended'])->save();
                $user->tokens()->delete();
                app(CreatorShutdown::class)->close($user->id);
            }
            DB::table('abuse_cases')->where('id', $case->id)->update(['status' => 'resolved', 'resolution_note' => $data['resolution_note'], 'updated_at' => now()]);
            Audit::record($request->user()->id, 'abuse.'.$data['action'], $case->id, $data['resolution_note']);

            return response()->json(['status' => 'resolved']);
        });
    }

    public function auditLogs(Request $request)
    {
        $data = $request->validate(['action' => ['nullable', 'string', 'max:80'], 'actor_user_id' => ['nullable', 'integer'],
            'from' => ['nullable', 'date'], 'to' => ['nullable', 'date']]);
        $query = DB::table('audit_logs');
        foreach (['action', 'actor_user_id'] as $field) {
            if (isset($data[$field])) {
                $query->where($field, $data[$field]);
            }
        }
        if (isset($data['from'])) {
            $query->where('created_at', '>=', $data['from']);
        }
        if (isset($data['to'])) {
            $query->where('created_at', '<=', $data['to']);
        }

        return response()->json($query->orderByDesc('created_at')->paginate(50));
    }
}
