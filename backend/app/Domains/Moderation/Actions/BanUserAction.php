<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\User;
use Carbon\CarbonInterface;

class BanUserAction
{
    public function execute(User $actor, User $target, ?string $reason, ?CarbonInterface $bannedUntil): User
    {
        $target->forceFill([
            'is_banned' => true,
            'ban_reason' => $reason,
            'banned_until' => $bannedUntil,
        ])->save();

        AdminAudit::log($actor, 'moderation_ban_user', 'user', $target->id, array_filter([
            'reason' => $reason,
            'banned_until' => $bannedUntil?->toIso8601String(),
        ]));

        return $target->fresh();
    }
}
