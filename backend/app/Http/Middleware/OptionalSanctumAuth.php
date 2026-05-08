<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * Resolves an authenticated user from a Bearer token when present, without failing when missing.
 */
final class OptionalSanctumAuth
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $raw = $request->bearerToken();
        if ($raw === null || $raw === '') {
            return $next($request);
        }

        $token = PersonalAccessToken::findToken($raw);
        if ($token?->tokenable !== null) {
            $user = $token->tokenable;
            auth()->guard('sanctum')->setUser($user);
            $request->setUserResolver(static function (?string $guard = null) use ($user) {
                if ($guard === null || $guard === 'sanctum') {
                    return $user;
                }

                return auth()->guard($guard)->user();
            });
        }

        return $next($request);
    }
}
