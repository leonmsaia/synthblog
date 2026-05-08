<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Domains\Posts\Actions\DeletePostAction;
use App\Models\Post;
use App\Models\User;
use App\Support\FeedCache;

class DeletePostAdminAction
{
    public function __construct(
        private readonly DeletePostAction $deletePost,
    ) {}

    public function execute(User $actor, Post $post): void
    {
        if ($post->trashed()) {
            return;
        }

        $this->deletePost->execute($post);
        FeedCache::bump();
        AdminAudit::log($actor, 'admin_post_deleted', 'post', $post->id);
    }
}
