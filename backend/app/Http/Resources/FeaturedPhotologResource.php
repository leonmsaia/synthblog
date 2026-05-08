<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domains\Profiles\Services\PhotologActivityPresenter;
use App\Domains\Profiles\Services\ProfileThemeResolver;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class FeaturedPhotologResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $this->resource->loadMissing('profile', 'userSetting');
        $theme = ProfileThemeResolver::resolve($this->resource);
        $tagline = isset($theme['tagline']) && is_string($theme['tagline']) ? trim($theme['tagline']) : '';

        $avatar = $this->resource->userSetting?->avatar_url;
        if (! is_string($avatar) || $avatar === '') {
            $avatar = $this->resource->avatarUrl(64);
        }

        $latestRaw = $this->resource->latest_post_ts ?? null;
        $latestAt = null;
        if ($latestRaw !== null) {
            $latestAt = Carbon::parse($latestRaw)->utc()->toIso8601String();
        }
        $tz = is_string($this->resource->timezone) && $this->resource->timezone !== ''
            ? $this->resource->timezone
            : (string) config('app.timezone', 'UTC');
        $photologActivity = PhotologActivityPresenter::fromLatestTimestamp(
            $latestRaw !== null ? (string) $latestRaw : null,
            $tz,
        );

        return [
            'username' => $this->username,
            'name' => $this->name,
            'tagline' => $tagline !== '' ? $tagline : null,
            'avatar_url' => $avatar,
            'recent_posts_count' => (int) ($this->resource->recent_posts_count ?? 0),
            'latest_post_at' => $latestAt,
            'photolog_activity' => $photologActivity,
        ];
    }
}
