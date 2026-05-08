<?php

declare(strict_types=1);

namespace App\Domains\Activity\Actions;

use App\Models\User;

class MarkActivitySeenAction
{
    public function execute(User $viewer): void
    {
        $viewer->forceFill([
            'last_activity_seen_at' => now(),
        ])->save();
    }
}
