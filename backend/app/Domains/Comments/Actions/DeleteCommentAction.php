<?php

declare(strict_types=1);

namespace App\Domains\Comments\Actions;

use App\Models\Comment;

class DeleteCommentAction
{
    public function execute(Comment $comment): void
    {
        $comment->delete();
    }
}
