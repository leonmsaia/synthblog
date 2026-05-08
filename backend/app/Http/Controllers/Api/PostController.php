<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Posts\Actions\CreateDailyPostAction;
use App\Domains\Posts\Actions\DeletePostAction;
use App\Domains\Posts\Actions\ListPostsForUsernameAction;
use App\Domains\Posts\Actions\ShowPostAction;
use App\Domains\Posts\Requests\CreatePostRequest;
use App\Http\Controllers\Controller;
use App\Http\Resources\PostResource;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class PostController extends Controller
{
    public function indexByUser(
        Request $request,
        string $username,
        ListPostsForUsernameAction $action,
    ): AnonymousResourceCollection {
        $perPage = $this->perPage($request);

        return PostResource::collection($action->execute($username, $perPage));
    }

    public function store(CreatePostRequest $request, CreateDailyPostAction $action): JsonResponse
    {
        $validated = $request->validated();
        /** @var \Illuminate\Http\UploadedFile $image */
        $image = $request->file('image');

        $post = $action->execute($request->user(), $validated, $image);

        return (new PostResource($post))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Post $post, ShowPostAction $action): PostResource
    {
        return new PostResource($action->execute($post));
    }

    public function destroy(Post $post, DeletePostAction $action): Response
    {
        $this->authorize('delete', $post);

        $action->execute($post);

        return response()->noContent();
    }

    private function perPage(Request $request): int
    {
        $v = (int) $request->query('per_page', 15);

        return min(50, max(1, $v));
    }
}
