<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\Comment;
use App\Models\User;

class UnhideCommentAction
{
    public function execute(User $actor, Comment $comment): Comment
    {
        $comment->forceFill(['is_hidden' => false])->save();

        AdminAudit::log($actor, 'moderation_unhide_comment', 'comment', $comment->id);

        return $comment->fresh();
    }
}
