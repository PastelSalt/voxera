<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\DB;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Database traits wipe the database, so check the target before they run.
     */
    protected function setUpTraits()
    {
        $connection = DB::connection();
        self::assertDisposableDatabase($connection->getDriverName(), (string) $connection->getDatabaseName());

        return parent::setUpTraits();
    }

    public static function assertDisposableDatabase(string $driver, string $database): void
    {
        if ($driver !== 'sqlite' && ! str_ends_with($database, '_test')) {
            throw new RuntimeException("Refusing to run tests against \"{$database}\": the database name must end in _test.");
        }
    }
}
