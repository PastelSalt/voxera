<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthEndpointTest extends TestCase
{
    public function test_health_endpoint_returns_expected_json(): void
    {
        $response = $this->getJson('/api/health');

        $response
            ->assertOk()
            ->assertJsonStructure([
                'status',
                'service',
                'version',
                'database',
                'timestamp',
            ])
            ->assertJson([
                'status' => 'ok',
                'service' => 'voxera-api',
                'version' => '0.1.0',
            ]);
    }

    public function test_v1_health_endpoint_returns_expected_json(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response
            ->assertOk()
            ->assertJsonStructure([
                'status',
                'service',
                'version',
                'database',
                'timestamp',
            ])
            ->assertJson([
                'status' => 'ok',
                'service' => 'voxera-api',
                'version' => '0.1.0',
            ]);
    }
}
