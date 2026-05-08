<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * If no Authorization header, treat httpOnly access_token cookie as Bearer for Sanctum.
 */
class InjectSanctumBearerFromCookie
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->bearerToken()) {
            $name = config('auth_cookies.access_name', 'access_token');
            $cookie = $request->cookie($name);
            if (is_string($cookie) && $cookie !== '') {
                $request->headers->set('Authorization', 'Bearer '.$cookie);
            }
        }

        return $next($request);
    }
}
