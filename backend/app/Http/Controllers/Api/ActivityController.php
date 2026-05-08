<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Activity\Actions\CountUnreadActivitiesForViewerAction;
use App\Domains\Activity\Actions\ListActivityForViewerAction;
use App\Domains\Activity\Actions\MarkActivitySeenAction;
use App\Http\Controllers\Controller;
use App\Http\Resources\ActivityResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ActivityController extends Controller
{
    public function index(Request $request, ListActivityForViewerAction $action): AnonymousResourceCollection
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 20)));
        $page = max(1, (int) $request->query('page', 1));

        return ActivityResource::collection(
            $action->execute($request->user(), $perPage, $page),
        );
    }

    public function unreadCount(Request $request, CountUnreadActivitiesForViewerAction $action): JsonResponse
    {
        return response()->json([
            'count' => $action->execute($request->user()),
        ]);
    }

    public function markSeen(Request $request, MarkActivitySeenAction $action): Response
    {
        $action->execute($request->user());

        return response()->noContent();
    }
}
