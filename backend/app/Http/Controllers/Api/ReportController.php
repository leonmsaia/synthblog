<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Moderation\Actions\CreateReportAction;
use App\Domains\Moderation\Requests\StoreReportRequest;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

class ReportController extends Controller
{
    public function store(StoreReportRequest $request, CreateReportAction $action): JsonResponse
    {
        $validated = $request->validated();
        $report = $action->execute(
            $request->user('sanctum'),
            $validated['target_type'],
            (int) $validated['target_id'],
            $validated['reason'],
            $validated['message'] ?? null,
        );

        return response()->json([
            'data' => [
                'id' => $report->id,
                'status' => $report->status,
            ],
        ], Response::HTTP_CREATED);
    }
}
