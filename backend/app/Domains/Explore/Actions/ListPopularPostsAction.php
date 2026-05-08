<?php

declare(strict_types=1);

namespace App\Domains\Explore\Actions;

use App\Models\Post;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ListPopularPostsAction
{
    /**
     * @return LengthAwarePaginator<int, Post>
     */
    public function execute(int $perPage = 15): LengthAwarePaginator
    {
        return Post::query()
            ->where('is_hidden', false)
            ->with(['user.subscriptions', 'mediaAssets'])
            ->withCount('comments')
            ->orderByDesc('comments_count')
            ->orderByDesc('published_at')
            ->paginate($perPage);
    }
}
