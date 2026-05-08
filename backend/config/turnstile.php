<?php

/**
 * Cloudflare Turnstile (optional bot protection for writes).
 *
 * @see https://developers.cloudflare.com/turnstile/
 */
return [

    'enabled' => filter_var(env('TURNSTILE_ENABLED', false), FILTER_VALIDATE_BOOLEAN),

    /** Server-side secret (never expose to the browser). */
    'secret_key' => env('TURNSTILE_SECRET_KEY', ''),

    /**
     * Site key is for the frontend only (NEXT_PUBLIC_TURNSTILE_SITE_KEY in Next.js).
     * Not used by Laravel; documented here for ops parity with .env.example.
     */
    'site_key' => env('TURNSTILE_SITE_KEY', ''),

];
