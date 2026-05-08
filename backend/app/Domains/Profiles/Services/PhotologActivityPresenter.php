<?php

declare(strict_types=1);

namespace App\Domains\Profiles\Services;

use Carbon\Carbon;

/**
 * Structured “alive photolog” hints for clients (i18n keys on the frontend).
 */
final class PhotologActivityPresenter
{
    /**
     * @return array{level: string, seconds_since: int|null}
     */
    public static function fromLatestTimestamp(?string $latestRaw, string $timezone): array
    {
        if ($latestRaw === null || $latestRaw === '') {
            return ['level' => 'quiet', 'seconds_since' => null];
        }

        $tz = $timezone !== '' ? $timezone : (string) config('app.timezone', 'UTC');
        $latest = Carbon::parse($latestRaw)->timezone($tz);
        $now = Carbon::now($tz);
        $seconds = max(0, $now->getTimestamp() - $latest->getTimestamp());

        $level = 'quiet';
        if ($seconds < 86400 && $latest->isSameDay($now)) {
            $level = 'today';
        } elseif ($seconds < 86400 * 3) {
            $level = 'active';
        } elseif ($seconds < 86400 * 14) {
            $level = 'recent';
        }

        return ['level' => $level, 'seconds_since' => $seconds];
    }
}
