<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Facades\Cache;

final class FeedCache
{
    public const EPOCH_KEY = 'feed:epoch';

    /**
     * Invalidate cached feed pages by bumping a global epoch (cheap vs. tagging).
     */
    public static function bump(): void
    {
        $ttl = (int) config('feed.cache_ttl', 0);
        if ($ttl <= 0) {
            return;
        }

        $storeName = config('feed.cache_store');
        if ($storeName === null || $storeName === '') {
            return;
        }

        $cache = Cache::store($storeName);
        $next = ((int) $cache->get(self::EPOCH_KEY, 0)) + 1;
        $cache->put(self::EPOCH_KEY, $next, now()->addYears(5));
    }

    public static function currentEpoch(): int
    {
        $storeName = config('feed.cache_store');
        if ($storeName === null || $storeName === '') {
            return 0;
        }

        return (int) Cache::store($storeName)->get(self::EPOCH_KEY, 0);
    }
}
