<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\JsonResponse;

final class AuthCookieResponder
{
    public static function attach(JsonResponse $response, string $plainAccess, string $plainRefresh): JsonResponse
    {
        $secure = (bool) config('auth_cookies.secure');
        $same = (string) config('auth_cookies.same_site', 'lax');
        $accessName = (string) config('auth_cookies.access_name');
        $refreshName = (string) config('auth_cookies.refresh_name');
        $accessMin = max(1, (int) config('auth_cookies.access_ttl_minutes', 15));
        $refreshMin = max(1, (int) config('auth_cookies.refresh_ttl_days', 7)) * 24 * 60;

        return $response
            ->cookie($accessName, $plainAccess, $accessMin, '/', null, $secure, true, false, $same)
            ->cookie($refreshName, $plainRefresh, $refreshMin, '/', null, $secure, true, false, $same);
    }

    public static function forget(JsonResponse $response): JsonResponse
    {
        $secure = (bool) config('auth_cookies.secure');
        $same = (string) config('auth_cookies.same_site', 'lax');
        $accessName = (string) config('auth_cookies.access_name');
        $refreshName = (string) config('auth_cookies.refresh_name');

        return $response
            ->withoutCookie($accessName, '/', null)
            ->withoutCookie($refreshName, '/', null);
    }
}
