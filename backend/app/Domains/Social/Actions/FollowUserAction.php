<?php

declare(strict_types=1);

namespace App\Domains\Social\Actions;

use App\Models\User;
use App\Support\FeedCache;
use Illuminate\Validation\ValidationException;

class FollowUserAction
{
    public function execute(User $follower, string $targetUsername): void
    {
        $target = User::query()->where('username', $targetUsername)->firstOrFail();

        if ($follower->id === $target->id) {
            throw ValidationException::withMessages([
                'user' => ['You cannot follow yourself.'],
            ]);
        }

        $changes = $follower->following()->syncWithoutDetaching([$target->id]);

        if ($changes['attached'] !== []) {
            FeedCache::bump();
        }
    }
}
