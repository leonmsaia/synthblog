<?php

declare(strict_types=1);

namespace App\Domains\Activity\Actions;

use App\Domains\Activity\ActivityFeedScope;
use App\Models\Activity;
use App\Models\User;

class CountUnreadActivitiesForViewerAction
{
    /**
     * Count timeline activities newer than the viewer's last mark-seen (all if never marked).
     */
    public function execute(User $viewer): int
    {
        $query = ActivityFeedScope::apply(Activity::query(), $viewer);

        if ($viewer->last_activity_seen_at !== null) {
            $query->where('activities.created_at', '>', $viewer->last_activity_seen_at);
        }

        return $query->count();
    }
}
