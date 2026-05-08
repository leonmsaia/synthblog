<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\UserSetting */
class UserSettingResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'theme_color' => $this->theme_color,
            'background_color' => $this->background_color,
            'font_family' => $this->font_family,
            'font_size' => $this->font_size,
            'profile_layout' => $this->profile_layout,
            'bio' => $this->bio,
            'avatar_url' => $this->avatar_url,
            'banner_url' => $this->banner_url,
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
