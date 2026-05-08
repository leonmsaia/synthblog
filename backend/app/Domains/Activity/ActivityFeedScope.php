<?php

declare(strict_types=1);

namespace App\Domains\Activity;

use App\Models\Activity;
use App\Models\Favorite;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

final class ActivityFeedScope
{
    /**
     * Activities visible on the viewer's timeline (favorited actors or targeting the viewer).
     *
     * @param  Builder<Activity>  $query
     * @return Builder<Activity>
     */
    public static function apply(Builder $query, User $viewer): Builder
    {
        $favoriteActorIds = Favorite::query()
            ->where('user_id', $viewer->id)
            ->pluck('favorite_user_id')
            ->unique()
            ->values()
            ->all();

        return $query
            ->where(function ($q) use ($viewer, $favoriteActorIds): void {
                $q->where('activities.target_user_id', $viewer->id);
                if ($favoriteActorIds !== []) {
                    $q->orWhereIn('activities.actor_user_id', $favoriteActorIds);
                }
            })
            ->whereHas('actor', static fn ($sub) => $sub->whereNull('deleted_at'));
    }
}
