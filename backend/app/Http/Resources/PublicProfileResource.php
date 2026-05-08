<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domains\Posts\Services\DailyPostLimitService;
use App\Domains\Profiles\Services\PhotologActivityPresenter;
use App\Domains\Profiles\Services\ProfileThemeResolver;
use App\Models\Favorite;
use App\Models\Post;
use App\Models\User as ProfileUserModel;
use App\Models\PostDailyLimit;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class PublicProfileResource extends JsonResource
{
    private static function photologFontFamilySlug(string $canonical): string
    {
        $map = [
            'Arial' => 'arial',
            'Verdana' => 'verdana',
            'Tahoma' => 'tahoma',
            'Trebuchet MS' => 'trebuchet',
            'Times New Roman' => 'times',
            'Georgia' => 'georgia',
            'Courier New' => 'mono',
            'Comic Sans MS' => 'comic-sans',
        ];

        return $map[$canonical] ?? 'verdana';
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $limitService = app(DailyPostLimitService::class);
        $localToday = $limitService->localDateForUser($this->resource, now());
        $isOwner = $request->user()?->id === $this->id;

        $resolvedTheme = ProfileThemeResolver::resolve($this->resource);
        $s = $this->relationLoaded('userSetting') ? $this->userSetting : null;
        $canonicalFont = (string) ($resolvedTheme['font_family'] ?? 'Verdana');

        $latestPostRaw = Post::query()
            ->where('user_id', $this->id)
            ->where('is_hidden', false)
            ->max(DB::raw('coalesce(published_at, created_at)'));

        $latestPostAt = null;
        $photologUpdatedToday = false;
        $tz = $this->timezone !== null && $this->timezone !== ''
            ? $this->timezone
            : (string) config('app.timezone', 'UTC');

        if ($latestPostRaw !== null) {
            $latestPostAt = Carbon::parse($latestPostRaw)->utc()->toIso8601String();
            $latestLocal = Carbon::parse($latestPostRaw)->timezone($tz);
            $photologUpdatedToday = $latestLocal->format('Y-m-d') === $localToday;
        }

        $photologActivity = PhotologActivityPresenter::fromLatestTimestamp(
            $latestPostRaw !== null ? (string) $latestPostRaw : null,
            is_string($tz) ? $tz : 'UTC',
        );

        $topFriendsPayload = [];
        $showTopFriends = ! empty($resolvedTheme['show_top_friends']);
        if ($showTopFriends) {
            $rawIds = $resolvedTheme['top_friend_user_ids'] ?? [];
            if (is_array($rawIds) && $rawIds !== []) {
                $intIds = array_values(array_unique(array_map(
                    static fn ($x): int => is_numeric($x) ? (int) $x : 0,
                    $rawIds,
                )));
                $intIds = array_values(array_filter($intIds, static fn (int $i): bool => $i > 0));
                $intIds = array_slice($intIds, 0, 8);
                if ($intIds !== []) {
                    $favorited = Favorite::query()
                        ->where('user_id', $this->id)
                        ->whereIn('favorite_user_id', $intIds)
                        ->pluck('favorite_user_id')
                        ->map(static fn ($id): int => (int) $id)
                        ->all();
                    $allowed = array_flip($favorited);
                    $ordered = array_values(array_filter(
                        $intIds,
                        static fn (int $id): bool => isset($allowed[$id]),
                    ));
                    if ($ordered !== []) {
                        $friends = ProfileUserModel::query()
                            ->whereIn('id', $ordered)
                            ->with('userSetting')
                            ->get()
                            ->keyBy('id');
                        foreach ($ordered as $fid) {
                            $u = $friends->get($fid);
                            if ($u === null) {
                                continue;
                            }
                            $u->loadMissing('userSetting');
                            $av = $u->userSetting?->avatar_url;
                            if (! is_string($av) || $av === '') {
                                $av = $u->avatarUrl(48);
                            }
                            $topFriendsPayload[] = [
                                'id' => $u->id,
                                'username' => $u->username,
                                'avatar_url' => $av,
                            ];
                        }
                    }
                }
            }
        }

        return [
            'id' => $this->id,
            'username' => $this->username,
            'name' => $this->name,
            'is_gold' => $this->is_gold,
            'bio' => $this->profile?->bio,
            'location' => $this->profile?->location,
            'website' => $this->profile?->website,
            'status_message' => $this->profile?->status_message,
            'is_public' => $this->profile?->is_public ?? true,
            'local_date_today' => $localToday,
            'max_posts_per_day' => $this->when($isOwner, fn () => $limitService->maxPostsPerDay($this->resource)),
            'posts_remaining_today' => $this->when($isOwner, function () use ($limitService, $localToday): int {
                $daily = PostDailyLimit::query()
                    ->where('user_id', $this->id)
                    ->where('limit_date', $localToday)
                    ->first();
                $used = (int) ($daily?->posts_count ?? 0);
                $max = $limitService->maxPostsPerDay($this->resource);

                return max(0, $max - $used);
            }),
            'followers_count' => $this->whenCounted('followers'),
            /** Outgoing: photologs this user has starred (sidebar list size). */
            'favorites_count' => (int) ($this->favorite_users_count ?? 0),
            'stats' => [
                'posts' => (int) ($this->posts_visible_count ?? 0),
                /** Incoming: users who have favorited this photolog. */
                'favorites' => (int) ($this->favorited_by_count ?? 0),
                'guestbook' => (int) ($this->guestbook_entries_visible_count ?? 0),
                'visits' => (int) ($this->profile_visits_count ?? 0),
            ],
            /** Most recent visible post (UTC ISO8601). */
            'latest_post_at' => $latestPostAt,
            /** Whether the latest visible post falls on this user's `local_date_today`. */
            'photolog_updated_today' => $photologUpdatedToday,
            /** Activity recency hint for clients (level + seconds_since). */
            'photolog_activity' => $photologActivity,
            /** Ordered top friends (subset of favorites), max 8. */
            'top_friends' => $topFriendsPayload,
            'viewer_has_favorited' => $this->when(
                $request->user() !== null && (int) $request->user()->id !== (int) $this->id,
                fn (): bool => Favorite::query()
                    ->where('user_id', $request->user()->id)
                    ->where('favorite_user_id', $this->id)
                    ->exists(),
            ),
            'profile' => $this->whenLoaded('profile', fn () => new ProfileResource($this->profile)),
            'theme_config' => $resolvedTheme,
            'photolog_theme' => [
                'theme_color' => $resolvedTheme['link_color'],
                'background_color' => $resolvedTheme['background_color'],
                'font_family' => self::photologFontFamilySlug($canonicalFont),
                'font_size' => $s?->font_size,
                'profile_layout' => $s?->profile_layout ?? 'classic',
                'avatar_url' => $s?->avatar_url,
                'banner_url' => $resolvedTheme['banner_url'] ?? null,
                'text_color' => $resolvedTheme['text_color'],
                'panel_color' => $resolvedTheme['panel_color'],
                'border_color' => $resolvedTheme['border_color'],
                'tagline' => $resolvedTheme['tagline'],
                'show_recent_photos' => (bool) ($resolvedTheme['show_recent_photos'] ?? true),
                'show_friends' => (bool) ($resolvedTheme['show_friends'] ?? true),
                'show_guestbook_preview' => (bool) ($resolvedTheme['show_guestbook_preview'] ?? true),
            ],
        ];
    }
}
