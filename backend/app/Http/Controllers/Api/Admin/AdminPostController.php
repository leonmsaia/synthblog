<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Domains\Admin\Actions\DeletePostAdminAction;
use App\Domains\Admin\Actions\ForceDeletePostAdminAction;
use App\Domains\Admin\Actions\ListPostsAction;
use App\Domains\Admin\Actions\ShowPostForAdminAction;
use App\Domains\Admin\Actions\UpdatePostAdminAction;
use App\Domains\Admin\Requests\UpdateAdminPostRequest;
use App\Domains\Moderation\Actions\HidePostAction;
use App\Domains\Moderation\Actions\UnhidePostAction;
use App\Domains\Moderation\Requests\ModerationReasonRequest;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminPostResource;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class AdminPostController extends Controller
{
    public function index(Request $request, ListPostsAction $action): AnonymousResourceCollection
    {
        $perPage = $this->perPage($request);
        $page = max(1, (int) $request->query('page', 1));
        $search = $request->query('q');
        $search = is_string($search) ? $search : null;
        $withTrashed = filter_var($request->query('with_trashed', false), FILTER_VALIDATE_BOOL);

        return AdminPostResource::collection(
            $action->execute($search, $withTrashed, $perPage, $page)
        );
    }

    public function show(int $id, ShowPostForAdminAction $action): AdminPostResource|JsonResponse
    {
        $post = $action->execute($id);
        if ($post === null) {
            return response()->json(['message' => 'Post not found.'], 404);
        }

        return new AdminPostResource($post);
    }

    public function update(
        UpdateAdminPostRequest $request,
        Post $adminPost,
        UpdatePostAdminAction $action,
    ): AdminPostResource {
        $post = $action->execute($request->user(), $adminPost, $request->validated());

        return new AdminPostResource($post);
    }

    public function hide(
        ModerationReasonRequest $request,
        Post $adminPost,
        HidePostAction $action,
    ): AdminPostResource {
        $post = $action->execute($request->user(), $adminPost, $request->validated('reason'));

        return new AdminPostResource($post);
    }

    public function unhide(Request $request, Post $adminPost, UnhidePostAction $action): AdminPostResource
    {
        return new AdminPostResource($action->execute($request->user(), $adminPost));
    }

    public function destroy(
        Request $request,
        Post $adminPost,
        DeletePostAdminAction $softDelete,
        ForceDeletePostAdminAction $forceDelete,
    ): Response|JsonResponse {
        $force = filter_var($request->query('force', false), FILTER_VALIDATE_BOOL);

        if ($force) {
            $forceDelete->execute($request->user(), $adminPost);
        } else {
            $softDelete->execute($request->user(), $adminPost);
        }

        return response()->noContent();
    }

    private function perPage(Request $request): int
    {
        $v = (int) $request->query('per_page', 20);

        return min(100, max(1, $v));
    }
}
