<?php

declare(strict_types=1);

namespace App\Domains\Comments\Actions;

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use App\Services\ActivityService;
use App\Support\ActivityType;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class CreateCommentAction
{
    public function __construct(
        private readonly ActivityService $activityService,
    ) {}

    public function execute(Post $post, User $author, string $body): Comment
    {
        if ($post->is_hidden) {
            throw new NotFoundHttpException;
        }

        if (! $post->is_commentable) {
            abort(422, 'Comments are closed for this post.');
        }

        $comment = $post->comments()->create([
            'user_id' => $author->id,
            'body' => $body,
        ]);

        $comment->load('user');
        $post->loadMissing('user');

        $this->activityService->log(
            $author,
            ActivityType::COMMENT_CREATED,
            $comment,
            $post->user,
            [
                'post_id' => $post->id,
                'post_author_username' => $post->user->username,
            ],
        );

        return $comment;
    }
}
