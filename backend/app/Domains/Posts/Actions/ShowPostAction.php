<?php

declare(strict_types=1);

namespace App\Domains\Posts\Actions;

use App\Models\Post;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class ShowPostAction
{
    public function execute(Post $post): Post
    {
        if ($post->is_hidden) {
            throw new NotFoundHttpException;
        }

        return $post->load([
            'user.profile',
            'user.subscriptions',
            'mediaAssets',
            'comments' => fn ($q) => $q
                ->where('is_hidden', false)
                ->orderBy('created_at')
                ->with('user.subscriptions'),
        ]);
    }
}
