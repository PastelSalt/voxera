<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class MalformedIdTest extends TestCase
{
    use RefreshDatabase;

    #[DataProvider('routes')]
    public function test_a_malformed_id_is_not_found(string $method, string $uri): void
    {
        $admin = User::factory()->create(['email_verified_at' => now()]);
        $admin->forceFill(['role' => 'platform_admin', 'status' => 'active'])->save();
        Sanctum::actingAs($admin);

        $this->json($method, $uri)->assertNotFound();
    }

    public static function routes(): array
    {
        return [
            'assessment' => ['GET', '/api/v1/assessments/undefined'],
            'assessment delete' => ['DELETE', '/api/v1/assessments/undefined'],
            'attachment' => ['GET', '/api/v1/assessments/undefined/attachments/undefined'],
            'template' => ['GET', '/api/v1/templates/undefined'],
            'bank question' => ['DELETE', '/api/v1/questions/undefined'],
            'report' => ['GET', '/api/v1/reports/undefined/download'],
            'event' => ['GET', '/api/v1/events/undefined'],
            'live session' => ['GET', '/api/v1/sessions/undefined/state'],
            'organization' => ['GET', '/api/v1/organizations/undefined/members'],
            'framework' => ['PATCH', '/api/v1/frameworks/undefined'],
            'admin user' => ['PATCH', '/api/v1/admin/users/undefined'],
        ];
    }
}
