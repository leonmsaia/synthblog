<?php

declare(strict_types=1);

namespace App\Domains\Activity\Actions;

use App\Domains\Activity\ActivityFeedScope;
use App\Models\Activity;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ListActivityForViewerAction
{
    /**
     * Activities from people you have favorited, or that target you (public timeline).
     *
     * @return LengthAwarePaginator<int, Activity>
     */
    public function execute(User $viewer, int $perPage = 20, int $page = 1): LengthAwarePaginator
    {
        return ActivityFeedScope::apply(
            Activity::query()->with(['actor.subscriptions', 'targetUser.subscriptions']),
            $viewer,
        )
            ->orderByDesc('activities.created_at')
            ->paginate($perPage, ['*'], 'page', $page);
    }
}
