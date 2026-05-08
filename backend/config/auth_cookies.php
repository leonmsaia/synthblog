<?php

declare(strict_types=1);

return [
    /** Cookie names (must match Next.js middleware / BFF). */
    'access_name' => 'access_token',
    'refresh_name' => 'refresh_token',

    /** Sanctum personal access token lifetime (minutes). */
    'access_ttl_minutes' => (int) env('AUTH_ACCESS_TOKEN_TTL', 15),

    /** Refresh token row lifetime (days). */
    'refresh_ttl_days' => (int) env('AUTH_REFRESH_TOKEN_TTL_DAYS', 7),

    /** httpOnly cookie `secure` flag (HTTPS). */
    'secure' => filter_var(
        env('AUTH_COOKIE_SECURE', env('APP_ENV') === 'production' ? '1' : '0'),
        FILTER_VALIDATE_BOOLEAN,
    ),

    /**
     * SameSite: lax recommended behind reverse proxy for local dev;
     * use "strict" in production if all first-party navigations are acceptable.
     */
    'same_site' => env('AUTH_COOKIE_SAMESITE', 'lax'),

    /**
     * Shared secret so the Next.js BFF can receive plaintext tokens in JSON
     * (browser never sees this header).
     */
    'bff_secret' => env('SYNTHBLOG_BFF_SECRET', ''),
];
