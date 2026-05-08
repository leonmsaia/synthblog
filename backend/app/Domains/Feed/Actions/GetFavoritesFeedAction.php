<?php

declare(strict_types=1);

namespace App\Domains\Feed\Actions;

use App\Models\Favorite;
use App\Models\Post;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class GetFavoritesFeedAction
{
    /**
     * Reverse-chronological posts from photologs the user has favorited (no algorithm).
     *
     * @return LengthAwarePaginator<int, Post>
     */
    public function execute(User $user, int $perPage = 20, int $page = 1): LengthAwarePaginator
    {
        $favoriteUserIds = Favorite::query()
            ->where('user_id', $user->id)
            ->pluck('favorite_user_id')
            ->unique()
            ->values()
            ->all();

        return Post::query()
            ->select('posts.*')
            ->where('posts.is_hidden', false)
            ->whereIn('posts.user_id', $favoriteUserIds)
            ->withCount('comments')
            ->with(['user.subscriptions', 'mediaAssets'])
            ->selectRaw(
                'EXISTS (SELECT 1 FROM favorites WHERE favorites.user_id = ? AND favorites.favorite_user_id = posts.user_id) AS is_favorite',
                [$user->id],
            )
            ->latest('posts.created_at')
            ->paginate($perPage, ['*'], 'page', $page);
    }
}
