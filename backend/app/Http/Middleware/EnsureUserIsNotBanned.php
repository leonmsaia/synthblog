<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Blocks API use for accounts under an active ban (after Sanctum authentication).
 */
final class EnsureUserIsNotBanned
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('sanctum') ?? $request->user();
        if ($user instanceof User && $user->isBannedEffective()) {
            return response()->json([
                'message' => 'Your account is banned.',
            ], 403);
        }

        return $next($request);
    }
}
