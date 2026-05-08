<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\Comment;
use App\Models\User;

class HideCommentAction
{
    public function execute(User $actor, Comment $comment, ?string $reason): Comment
    {
        $comment->forceFill(['is_hidden' => true])->save();

        AdminAudit::log($actor, 'moderation_hide_comment', 'comment', $comment->id, array_filter([
            'reason' => $reason,
        ]));

        return $comment->fresh();
    }
}
