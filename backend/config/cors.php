<?php

/**
 * Cross-Origin Resource Sharing (CORS) for browser clients (e.g. the Next.js frontend).
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
 */

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    /*
     * Comma-separated origins in CORS_ALLOWED_ORIGINS. Use "*" (default) only for local development.
     */
    'allowed_origins' => value(function () {
        $raw = env('CORS_ALLOWED_ORIGINS', '*');

        if ($raw === null || $raw === '' || $raw === '*') {
            return ['*'];
        }

        return array_values(array_filter(array_map('trim', explode(',', (string) $raw))));
    }),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
