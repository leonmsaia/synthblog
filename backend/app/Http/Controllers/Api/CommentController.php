<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Comments\Actions\CreateCommentAction;
use App\Domains\Comments\Actions\DeleteCommentAction;
use App\Domains\Comments\Requests\StoreCommentRequest;
use App\Http\Controllers\Controller;
use App\Http\Resources\CommentResource;
use App\Models\Comment;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

class CommentController extends Controller
{
    public function store(
        StoreCommentRequest $request,
        Post $post,
        CreateCommentAction $action,
    ): JsonResponse {
        $comment = $action->execute(
            $post,
            $request->user(),
            $request->validated('body'),
        );

        return (new CommentResource($comment))
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(Comment $comment, DeleteCommentAction $action): Response
    {
        $this->authorize('delete', $comment);

        $action->execute($comment);

        return response()->noContent();
    }
}
