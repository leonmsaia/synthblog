<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Domains\Admin\Actions\CleanupOrphanMediaFilesAction;
use App\Domains\Admin\Actions\DeleteMediaAssetAdminAction;
use App\Domains\Admin\Actions\ListMediaAction;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminMediaAssetResource;
use App\Models\MediaAsset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class AdminMediaController extends Controller
{
    public function index(Request $request, ListMediaAction $action): AnonymousResourceCollection
    {
        $perPage = $this->perPage($request);
        $page = max(1, (int) $request->query('page', 1));
        $search = $request->query('q');
        $search = is_string($search) ? $search : null;
        $orphans = $request->query('orphans_only');
        $orphansOnly = $orphans === null ? null : filter_var($orphans, FILTER_VALIDATE_BOOL, FILTER_NULL_ON_FAILURE);

        return AdminMediaAssetResource::collection(
            $action->execute($search, $orphansOnly, $perPage, $page)
        );
    }

    public function destroy(Request $request, MediaAsset $adminMedia, DeleteMediaAssetAdminAction $action): Response
    {
        $action->execute($request->user(), $adminMedia);

        return response()->noContent();
    }

    public function cleanupOrphans(Request $request, CleanupOrphanMediaFilesAction $action): JsonResponse
    {
        $result = $action->execute($request->user());

        return response()->json($result);
    }

    private function perPage(Request $request): int
    {
        $v = (int) $request->query('per_page', 20);

        return min(100, max(1, $v));
    }
}
