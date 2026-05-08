<?php

declare(strict_types=1);

namespace App\Domains\Posts\Actions;

use App\Models\Post;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ListPostsForUsernameAction
{
    /**
     * @return LengthAwarePaginator<int, Post>
     */
    public function execute(string $username, int $perPage = 15): LengthAwarePaginator
    {
        $user = User::query()->where('username', $username)->firstOrFail();

        return Post::query()
            ->where('user_id', $user->id)
            ->where('is_hidden', false)
            ->with(['user.subscriptions', 'mediaAssets'])
            ->orderByDesc('published_at')
            ->paginate($perPage);
    }
}
