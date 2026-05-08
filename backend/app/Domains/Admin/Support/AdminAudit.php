<?php

declare(strict_types=1);

namespace App\Domains\Admin\Support;

use App\Models\Mongo\ActivityLog;
use App\Models\User;

/**
 * Best-effort MongoDB audit for admin actions (optional connection).
 */
final class AdminAudit
{
    /**
     * @param  array<string, mixed>|null  $metadata
     */
    public static function log(User $actor, string $action, string $targetType, ?int $targetId = null, ?array $metadata = null): void
    {
        try {
            $row = [
                'action' => $action,
                'actor_user_id' => $actor->id,
                'target_type' => $targetType,
                'target_id' => $targetId,
            ];
            if ($metadata !== null && $metadata !== []) {
                $row['metadata'] = $metadata;
            }
            ActivityLog::query()->create($row);
        } catch (\Throwable) {
            // Mongo optional.
        }
    }
}
