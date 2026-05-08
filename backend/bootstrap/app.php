<?php

/**
 * Application bootstrap: HTTP kernel, routing, middleware, and exception handling.
 */

use App\Exceptions\DailyPostLimitExceededException;
use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\EnsureReportsAuthIfRequired;
use App\Http\Middleware\EnsureUserIsNotBanned;
use App\Http\Middleware\InjectSanctumBearerFromCookie;
use App\Http\Middleware\OptionalSanctumAuth;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        /*
         * Trusted proxies (X-Forwarded-For, X-Forwarded-Proto, etc.)
         *
         * Safe default: trust NO proxies. Laravel uses the direct connection IP ($request->ip()).
         *
         * Set TRUSTED_PROXIES only when Synthblog runs behind a reverse proxy or CDN that
         * strips/forwards these headers correctly.
         *
         * Examples (comma-separated CIDRs or IPs):
         *   - Nginx on same Docker host: TRUSTED_PROXIES=172.18.0.0/16
         *   - Cloudflare IPv4 (see https://www.cloudflare.com/ips/): paste the published ranges
         *   - Trust all (dangerous; only isolated labs): TRUSTED_PROXIES=*
         *
         * Empty / unset => do not trust forwarded headers.
         */
        $trusted = env('TRUSTED_PROXIES');
        $at = [];
        if (is_string($trusted) && trim($trusted) !== '') {
            $trimmed = trim($trusted);
            if ($trimmed === '*') {
                $at = '*';
            } else {
                $at = array_values(array_filter(array_map(trim(...), explode(',', $trimmed))));
            }
        }
        $middleware->trustProxies(at: $at);

        /*
         * Stateless JSON API: there is no named `login` web route. Laravel's default redirectGuestsTo(route('login'))
         * would throw RouteNotFoundException when auth fails for clients that do not send Accept: application/json.
         */
        $middleware->redirectGuestsTo(null);

        /*
         * API group: throttle:api (see AppServiceProvider). Counters use Redis via ThrottleRequestsWithRedis.
         */
        $middleware->throttleApi(limiter: 'api', redis: true);

        $middleware->prependToGroup('api', InjectSanctumBearerFromCookie::class);

        $middleware->alias([
            'admin' => EnsureAdmin::class,
            'optional.sanctum' => OptionalSanctumAuth::class,
            'reports.auth' => EnsureReportsAuthIfRequired::class,
            'not_banned' => EnsureUserIsNotBanned::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(function (Request $request, \Throwable $e): bool {
            return $request->is('api/*')
                || $request->is('sanctum/csrf-cookie')
                || $request->expectsJson();
        });

        $exceptions->render(function (DailyPostLimitExceededException $e, $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'You have reached the maximum number of posts allowed for this calendar day.',
                    'code' => 'DAILY_POST_LIMIT_EXCEEDED',
                    'date' => $e->limitDate,
                    'max_posts_per_day' => $e->maxAllowed,
                ], $e->getStatusCode());
            }

            return null;
        });
    })->create();
