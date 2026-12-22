<?php

// Sends one JSON POST through the application in its own process, so that
// concurrent requests hold separate database connections.

use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';

$spec = json_decode(base64_decode($argv[1]), true, 512, JSON_THROW_ON_ERROR);
$server = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];
foreach ($spec['headers'] as $name => $value) {
    $server['HTTP_'.strtoupper(str_replace('-', '_', $name))] = $value;
}
$response = $app->make(Kernel::class)->handle(
    Request::create($spec['uri'], 'POST', [], [], [], $server, json_encode($spec['body'], JSON_THROW_ON_ERROR))
);

echo json_encode(['status' => $response->getStatusCode(), 'body' => json_decode($response->getContent(), true)]);
