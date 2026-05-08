<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class AdminUserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'username' => $this->username,
            'name' => $this->name,
            'email' => $this->email,
            'is_admin' => $this->isAdmin(),
            'is_banned' => (bool) $this->is_banned,
            'banned_until' => $this->banned_until?->toIso8601String(),
            'ban_reason' => $this->ban_reason,
            'is_gold' => $this->isGold(),
            'timezone' => $this->timezone,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
            'profile_theme_config' => $this->when(
                $this->relationLoaded('profile'),
                fn () => $this->profile?->theme_config,
            ),
        ];
    }
}
