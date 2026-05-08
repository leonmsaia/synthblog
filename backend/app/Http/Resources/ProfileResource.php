<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domains\Profiles\Services\ProfileThemeResolver;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Profile */
class ProfileResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $this->resource->loadMissing('user.userSetting');
        $user = $this->user;
        $themeConfig = $user !== null
            ? ProfileThemeResolver::resolve($user)
            : array_merge(ProfileThemeResolver::defaults(), ['banner_url' => null]);

        return [
            'bio' => $this->bio,
            'location' => $this->location,
            'website' => $this->website,
            'status_message' => $this->status_message,
            'is_public' => $this->is_public,
            'theme_config' => $themeConfig,
        ];
    }
}
