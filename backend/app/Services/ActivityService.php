<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class ActivityService
{
    /**
     * @param  array<string, mixed>  $metadata
     */
    public function log(
        User $actor,
        string $type,
        Model $subject,
        ?User $targetUser = null,
        array $metadata = [],
    ): Activity {
        return Activity::query()->create([
            'actor_user_id' => $actor->id,
            'target_user_id' => $targetUser?->id,
            'type' => $type,
            'subject_type' => $subject::class,
            'subject_id' => $subject->getKey(),
            'metadata' => $metadata === [] ? null : $metadata,
        ]);
    }
}
