<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\Post;
use App\Models\User;

class UnhidePostAction
{
    public function execute(User $actor, Post $post): Post
    {
        $post->forceFill([
            'is_hidden' => false,
            'hidden_reason' => null,
        ])->save();

        AdminAudit::log($actor, 'moderation_unhide_post', 'post', $post->id);

        return $post->fresh();
    }
}
