<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Models\Post;

class ShowPostForAdminAction
{
    public function execute(int $id): ?Post
    {
        return Post::query()
            ->withTrashed()
            ->with(['user' => static function ($q): void {
                $q->withTrashed();
            }])
            ->find($id);
    }
}
