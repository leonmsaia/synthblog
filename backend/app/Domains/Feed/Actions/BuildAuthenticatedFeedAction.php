<?php

declare(strict_types=1);

namespace App\Domains\Feed\Actions;

use App\Models\Follow;
use App\Models\Post;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class BuildAuthenticatedFeedAction
{
    /**
     * Feed = posts from users you follow plus your own, newest first.
     *
     * Redis ID-list caching was removed: it materialized unbounded post ID arrays per user.
     * Chronological DB pagination only until a safe bounded cache exists.
     *
     * @return LengthAwarePaginator<int, Post>
     */
    public function execute(User $user, int $perPage = 15, int $page = 1): LengthAwarePaginator
    {
        return $this->paginateFeed($user, $perPage, $page);
    }

    /**
     * @return LengthAwarePaginator<int, Post>
     */
    private function paginateFeed(User $user, int $perPage, int $page): LengthAwarePaginator
    {
        return $this->feedQuery($user)
            ->paginate($perPage, ['*'], 'page', $page);
    }

    /**
     * @return Builder<Post>
     */
    private function feedQuery(User $user): Builder
    {
        $followingIds = Follow::query()
            ->where('follower_id', $user->id)
            ->pluck('following_id');

        $authorIds = $followingIds->push($user->id)->unique()->values()->all();

        return Post::query()
            ->select('posts.*')
            ->where('posts.is_hidden', false)
            ->whereIn('posts.user_id', $authorIds)
            ->withCount('comments')
            ->with(['user.subscriptions', 'mediaAssets'])
            ->selectRaw(
                'EXISTS (SELECT 1 FROM favorites WHERE favorites.user_id = ? AND favorites.favorite_user_id = posts.user_id) AS is_favorite',
                [$user->id],
            )
            ->orderByDesc('posts.published_at');
    }
}
