<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\Post;
use App\Models\User;

class HidePostAction
{
    public function execute(User $actor, Post $post, ?string $reason): Post
    {
        $post->forceFill([
            'is_hidden' => true,
            'hidden_reason' => $reason,
        ])->save();

        AdminAudit::log($actor, 'moderation_hide_post', 'post', $post->id, array_filter([
            'reason' => $reason,
        ]));

        return $post->fresh();
    }
}
