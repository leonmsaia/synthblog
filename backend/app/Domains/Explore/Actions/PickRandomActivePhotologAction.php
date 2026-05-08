<?php

declare(strict_types=1);

namespace App\Domains\Explore\Actions;

use App\Models\User;
use Carbon\Carbon;

/**
 * Random photolog with at least one visible post in the freshness window.
 */
class PickRandomActivePhotologAction
{
    public function execute(int $activeWithinDays = 45): ?User
    {
        $activeWithinDays = max(7, min(120, $activeWithinDays));
        $since = Carbon::now()->subDays($activeWithinDays);

        return User::query()
            ->whereNull('deleted_at')
            ->where('is_banned', false)
            ->whereHas('posts', function ($q) use ($since): void {
                $q->where('is_hidden', false)
                    ->where(function ($q2) use ($since): void {
                        $q2->where('published_at', '>=', $since)
                            ->orWhere(function ($q3) use ($since): void {
                                $q3->whereNull('published_at')
                                    ->where('created_at', '>=', $since);
                            });
                    });
            })
            ->inRandomOrder()
            ->first();
    }
}
