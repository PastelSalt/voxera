<?php

namespace Tests\Unit;

use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;

class TestDatabaseGuardTest extends \PHPUnit\Framework\TestCase
{
    #[DataProvider('safeTargets')]
    public function test_disposable_databases_are_allowed(string $driver, string $database): void
    {
        TestCase::assertDisposableDatabase($driver, $database);

        $this->addToAssertionCount(1);
    }

    public static function safeTargets(): array
    {
        return [['sqlite', ':memory:'], ['pgsql', 'voxera_test']];
    }

    #[DataProvider('unsafeTargets')]
    public function test_other_server_databases_are_refused(string $database): void
    {
        $this->expectException(RuntimeException::class);

        TestCase::assertDisposableDatabase('pgsql', $database);
    }

    public static function unsafeTargets(): array
    {
        return [['voxera'], ['neondb'], ['voxera_test_copy'], ['']];
    }
}
