<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Activity */
class ActivityResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $actor = $this->actor;
        $target = $this->relationLoaded('targetUser') ? $this->targetUser : null;

        $viewerId = $request->user()?->id;

        return [
            'type' => $this->type,
            'created_at' => $this->created_at?->toIso8601String(),
            'targets_viewer' => $viewerId !== null
                && $this->target_user_id !== null
                && (int) $this->target_user_id === (int) $viewerId,
            'actor' => [
                'username' => $actor->username,
                'avatar_url' => $actor->avatarUrl(40),
            ],
            'subject' => [
                'type' => $this->subject_type,
                'id' => (int) $this->subject_id,
            ],
            'target' => $target !== null
                ? [
                    'username' => $target->username,
                    'avatar_url' => $target->avatarUrl(40),
                ]
                : null,
            'metadata' => $this->metadata ?? (object) [],
        ];
    }
}
