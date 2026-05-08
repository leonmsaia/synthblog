<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Throwable;

class QueueHealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $connection = (string) config('queue.default');
        $config = config("queue.connections.{$connection}");

        if (! is_array($config)) {
            return response()->json([
                'connection' => $connection,
                'driver' => null,
                'status' => 'error',
                'message' => 'Queue connection config missing.',
            ], 503);
        }

        $driver = (string) ($config['driver'] ?? 'unknown');

        try {
            [$status, $message, $extra] = $this->evaluate($connection, $driver, $config);
        } catch (Throwable $e) {
            return response()->json([
                'connection' => $connection,
                'driver' => $driver,
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 503);
        }

        $payload = array_merge([
            'connection' => $connection,
            'driver' => $driver,
            'status' => $status,
            'message' => $message,
        ], $extra);

        $code = $status === 'error' ? 503 : 200;

        return response()->json($payload, $code);
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{0: string, 1: string, 2: array<string, mixed>}
     */
    private function evaluate(string $connection, string $driver, array $config): array
    {
        return match ($driver) {
            'sync' => ['ok', 'Queue runs synchronously (no async worker).', []],
            'null' => ['ok', 'Queue uses the null driver (jobs are discarded).', []],
            'deferred' => ['ok', 'Deferred driver (jobs run after the HTTP response).', []],
            'background' => ['ok', 'Background driver.', []],
            'redis' => $this->checkRedis($config),
            'database' => $this->checkDatabase($config),
            'failover' => $this->checkFailover($config),
            default => [
                'degraded',
                'No connectivity probe for this driver; connection name and driver are listed for visibility.',
                [],
            ],
        };
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{0: string, 1: string, 2: array<string, mixed>}
     */
    private function checkRedis(array $config): array
    {
        $redisConnection = (string) ($config['connection'] ?? 'default');
        $pong = Redis::connection($redisConnection)->ping();
        $ok = $pong === true
            || $pong === '+PONG'
            || (is_string($pong) && strtoupper($pong) === 'PONG');

        if (! $ok) {
            return [
                'error',
                'Redis did not respond to ping as expected.',
                ['redis_connection' => $redisConnection],
            ];
        }

        return [
            'ok',
            'Redis queue backend responded.',
            ['redis_connection' => $redisConnection],
        ];
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{0: string, 1: string, 2: array<string, mixed>}
     */
    private function checkDatabase(array $config): array
    {
        $dbConnection = $config['connection'] ?? null;
        $table = (string) ($config['table'] ?? 'jobs');
        $query = DB::connection($dbConnection);
        $query->getPdo();

        $pending = null;
        try {
            $pending = (int) $query->table($table)->count();
        } catch (Throwable) {
            // e.g. migrations not run — still report DB reachable
        }

        $extra = [
            'database_connection' => $dbConnection ?? (string) config('database.default'),
            'jobs_table' => $table,
        ];
        if ($pending !== null) {
            $extra['pending_jobs'] = $pending;
        }

        return ['ok', 'Database queue backend is reachable.', $extra];
    }

    /**
     * @param  array<string, mixed>  $config
     * @return array{0: string, 1: string, 2: array<string, mixed>}
     */
    private function checkFailover(array $config): array
    {
        $connections = $config['connections'] ?? [];
        if (! is_array($connections) || $connections === []) {
            return ['error', 'Failover queue has no target connections.', []];
        }

        $first = (string) $connections[0];
        $inner = config("queue.connections.{$first}");
        if (! is_array($inner)) {
            return [
                'error',
                "Failover target \"{$first}\" is not configured.",
                ['failover_targets' => $connections],
            ];
        }

        $driver = (string) ($inner['driver'] ?? 'unknown');
        [$status, $message, $extra] = $this->evaluate($first, $driver, $inner);

        return [
            $status,
            $message,
            array_merge($extra, [
                'failover_primary' => $first,
                'failover_targets' => $connections,
            ]),
        ];
    }
}
