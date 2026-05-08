<?php

declare(strict_types=1);

namespace App\Domains\Posts\Services;

use App\Models\User;
use Carbon\CarbonInterface;
use DateTimeZone;
use InvalidArgumentException;

/**
 * Computes per-user daily post caps and local calendar dates (testable via Carbon::setTestNow()).
 */
class DailyPostLimitService
{
    /**
     * Effective PHP timezone for the user; invalid stored values fall back to the app default.
     */
    public function timezoneForUser(User $user): DateTimeZone
    {
        $tzId = $user->timezone;

        if (is_string($tzId) && $tzId !== '' && in_array($tzId, timezone_identifiers_list(), true)) {
            try {
                return new DateTimeZone($tzId);
            } catch (InvalidArgumentException) {
                // fall through
            }
        }

        return new DateTimeZone(config('app.timezone', 'UTC'));
    }

    /**
     * Calendar date (Y-m-d) in the user's local timezone for the given instant.
     */
    public function localDateForUser(User $user, CarbonInterface $at): string
    {
        return $at->copy()->timezone($this->timezoneForUser($user))->toDateString();
    }

    /**
     * Maximum posts allowed on a single local calendar day by active plan.
     */
    public function maxPostsPerDay(User $user): int
    {
        $default = max(1, (int) config('posts.default_max_posts_per_day', 1));
        $limits = config('posts.daily_post_limits', []);
        $planKey = $user->currentPlanKey();
        $fromPlan = data_get($limits, $planKey);

        if (is_numeric($fromPlan)) {
            return max(1, (int) $fromPlan);
        }

        return $default;
    }

    public function lockKey(User $user, string $localDate): string
    {
        return sprintf('posts:daily:%d:%s', $user->id, $localDate);
    }
}
