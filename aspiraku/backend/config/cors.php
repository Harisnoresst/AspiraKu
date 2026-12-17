<?php

// CORS: hanya izinkan domain frontend dari env (lihat .env.example FRONTEND_URL).
// Laravel 11: konfigurasi CORS via config/cors.php.

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:5173')],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
