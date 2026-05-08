<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Domains\Admin\Actions\ClearApplicationCacheAction;
use App\Domains\Admin\Actions\RegenerateMediaVariantsAdminAction;
use App\Http\Controllers\Api\QueueHealthController;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminSystemController extends Controller
{
    public function health(): JsonResponse
    {
        $queue = app(QueueHealthController::class)();
        $queueData = $queue->getData(true);
        if (! is_array($queueData)) {
            $queueData = ['raw' => $queueData];
        }

        return response()->json([
            'api' => [
                'status' => 'ok',
                'service' => 'synthblog-api',
            ],
            'database' => $this->databaseProbe(),
            'queue' => $queueData,
        ]);
    }

    public function queue(): JsonResponse
    {
        return app(QueueHealthController::class)();
    }

    public function clearCache(Request $request, ClearApplicationCacheAction $action): JsonResponse
    {
        $result = $action->execute();

        return response()->json($result);
    }

    public function regenerateMedia(Request $request, RegenerateMediaVariantsAdminAction $action): JsonResponse
    {
        $code = $action->execute();

        return response()->json([
            'artisan_exit_code' => $code,
        ]);
    }

    /**
     * @return array{status: string, message?: string}
     */
    private function databaseProbe(): array
    {
        try {
            DB::connection()->getPdo();

            return ['status' => 'ok'];
        } catch (\Throwable $e) {
            return [
                'status' => 'error',
                'message' => $e->getMessage(),
            ];
        }
    }
}
