<?php

declare(strict_types=1);

namespace App\Domains\Social\Actions;

use App\Models\User;
use App\Support\FeedCache;

class UnfollowUserAction
{
    public function execute(User $follower, string $targetUsername): void
    {
        $target = User::query()->where('username', $targetUsername)->firstOrFail();

        $detached = $follower->following()->detach($target->id);

        if ($detached > 0) {
            FeedCache::bump();
        }
    }
}
