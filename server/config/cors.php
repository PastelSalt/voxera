<?php

// The development server's addresses are allowed only on a developer's machine.
$local = in_array(env('APP_ENV', 'production'), ['local', 'testing'], true);

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_unique(array_filter([
        rtrim((string) env('FRONTEND_URL', $local ? 'http://localhost:5173' : ''), '/'),
        ...($local ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : []),
    ]))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // The client signs requests with a bearer token, never with cookies.
    'supports_credentials' => false,

];
