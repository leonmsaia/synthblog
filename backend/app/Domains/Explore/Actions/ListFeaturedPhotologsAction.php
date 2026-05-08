<?php

declare(strict_types=1);

namespace App\Domains\Explore\Actions;

use App\Models\Post;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Simple “alive site” discovery: users with recent public posts, ranked by activity in the window.
 */
class ListFeaturedPhotologsAction
{
    /**
     * @return Collection<int, User>
     */
    public function execute(int $limit = 12, int $windowDays = 14): Collection
    {
        $limit = max(1, min(24, $limit));
        $windowDays = max(1, min(90, $windowDays));
        $since = now()->subDays($windowDays);

        return User::query()
            ->select('users.*')
            ->addSelect([
                'latest_post_ts' => Post::query()
                    ->selectRaw('max(coalesce(published_at, created_at))')
                    ->whereColumn('user_id', 'users.id')
                    ->where('is_hidden', false),
            ])
            ->whereNull('users.deleted_at')
            ->where('users.is_banned', false)
            ->with(['profile', 'userSetting'])
            ->withCount([
                'posts as recent_posts_count' => function ($q) use ($since): void {
                    $q->where('is_hidden', false)
                        ->where(function ($q2) use ($since): void {
                            $q2->where('published_at', '>=', $since)
                                ->orWhere(function ($q3) use ($since): void {
                                    $q3->whereNull('published_at')
                                        ->where('created_at', '>=', $since);
                                });
                        });
                },
            ])
            ->having('recent_posts_count', '>', 0)
            ->orderByDesc('recent_posts_count')
            ->orderBy('users.username')
            ->limit($limit)
            ->get();
    }
}
