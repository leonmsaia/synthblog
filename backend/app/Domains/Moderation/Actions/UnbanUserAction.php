<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\User;

class UnbanUserAction
{
    public function execute(User $actor, User $target): User
    {
        $target->forceFill([
            'is_banned' => false,
            'ban_reason' => null,
            'banned_until' => null,
        ])->save();

        AdminAudit::log($actor, 'moderation_unban_user', 'user', $target->id);

        return $target->fresh();
    }
}
