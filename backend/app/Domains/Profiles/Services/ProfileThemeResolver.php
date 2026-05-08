<?php

declare(strict_types=1);

namespace App\Domains\Profiles\Services;

use App\Models\MediaAsset;
use App\Models\User;
use App\Models\UserSetting;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProfileThemeResolver
{
    /** @return list<string> */
    public static function allowedMoodKeys(): array
    {
        return [
            'happy',
            'sad',
            'bored',
            'angry',
            'love',
            'sleepy',
            'hyper',
            'dead_inside',
        ];
    }

    /** @return list<string> */
    public static function allowedDividerStyles(): array
    {
        return ['none', 'stars', 'hearts', 'cyber', 'glitter_line'];
    }

    /** @return list<string> */
    public static function allowedFonts(): array
    {
        return [
            'Arial',
            'Verdana',
            'Tahoma',
            'Trebuchet MS',
            'Times New Roman',
            'Georgia',
            'Courier New',
            'Comic Sans MS',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function defaults(): array
    {
        return [
            'background_color' => '#E8E8E8',
            'background_type' => 'color',
            /** @see UpdateProfileRequest / theme packs */
            'background_image_url' => null,
            'text_color' => '#000000',
            'link_color' => '#0000EE',
            'panel_color' => '#F0F0F0',
            'border_color' => '#999999',
            'font_family' => 'Verdana',
            'tagline' => '',
            'banner_media_asset_id' => null,
            'show_recent_photos' => true,
            'show_friends' => true,
            'show_guestbook_preview' => true,
            'enable_blink' => false,
            'enable_marquee' => false,
            'ascii_art' => null,
            /** First-session tips panel (not a wizard). */
            'onboarding_dismissed' => false,
            /** Preset mood icon key; status line stays in profile.status_message. */
            'mood_key' => null,
            /** Up to 8 favorite_user_id values, manual order (MySpace-style top 8). */
            'top_friend_user_ids' => [],
            /** 88×31-style button image URLs (https), max 10. */
            'profile_stamps' => [],
            'divider_style' => 'none',
            'cursor_sparkles' => false,
            'show_top_friends' => true,
        ];
    }

    /**
     * @param  array<string, mixed>|null  $stored
     * @param  array<string, mixed>  $patch
     * @return array<string, mixed>
     */
    public static function mergePatch(?array $stored, array $patch): array
    {
        $baseKeys = array_keys(self::defaults());
        $baseKeys[] = 'banner_media_asset_id';

        $out = array_merge(self::defaults(), $stored ?? []);

        foreach ($patch as $k => $v) {
            if (! in_array($k, $baseKeys, true)) {
                continue;
            }
            if ($k === 'banner_media_asset_id' && $v === null) {
                $out[$k] = null;

                continue;
            }
            if ($k === 'background_image_url' && (is_string($v) && $v === '')) {
                $out[$k] = null;

                continue;
            }
            if ($k === 'ascii_art') {
                if ($v === null || $v === '') {
                    $out[$k] = null;

                    continue;
                }
                if (is_string($v)) {
                    $stripped = strip_tags($v);
                    $out[$k] = $stripped === '' ? null : Str::limit($stripped, 1000, '');

                    continue;
                }
                $out[$k] = null;

                continue;
            }
            if ($k === 'enable_blink' || $k === 'enable_marquee' || $k === 'onboarding_dismissed' || $k === 'cursor_sparkles' || $k === 'show_top_friends') {
                $out[$k] = (bool) $v;

                continue;
            }
            if ($k === 'mood_key') {
                if ($v === null || $v === '') {
                    $out[$k] = null;

                    continue;
                }
                $mk = is_string($v) ? strtolower(trim($v)) : '';
                $out[$k] = in_array($mk, self::allowedMoodKeys(), true) ? $mk : null;

                continue;
            }
            if ($k === 'divider_style') {
                $ds = is_string($v) ? strtolower(trim($v)) : 'none';
                $out[$k] = in_array($ds, self::allowedDividerStyles(), true) ? $ds : 'none';

                continue;
            }
            if ($k === 'top_friend_user_ids') {
                if (! is_array($v)) {
                    $out[$k] = [];

                    continue;
                }
                $ids = array_values(array_unique(array_map(
                    static fn ($x): int => is_numeric($x) ? (int) $x : 0,
                    $v,
                )));
                $ids = array_values(array_filter($ids, static fn (int $i): bool => $i > 0));
                $out[$k] = array_slice($ids, 0, 8);

                continue;
            }
            if ($k === 'profile_stamps') {
                if (! is_array($v)) {
                    $out[$k] = [];

                    continue;
                }
                $urls = [];
                foreach ($v as $item) {
                    if (! is_string($item)) {
                        continue;
                    }
                    $u = trim($item);
                    if ($u === '' || count($urls) >= 10) {
                        continue;
                    }
                    if (! Str::startsWith(strtolower($u), 'https://')) {
                        continue;
                    }
                    if (strlen($u) > 2048) {
                        continue;
                    }
                    $urls[] = $u;
                }
                $out[$k] = $urls;

                continue;
            }
            $out[$k] = $v;
        }

        return $out;
    }

    /**
     * @param  array<string, mixed>  $merged
     * @return array<string, mixed>
     */
    public static function withBannerUrl(User $user, array $merged): array
    {
        $bannerUrl = null;
        $id = $merged['banner_media_asset_id'] ?? null;
        if (is_int($id) || (is_string($id) && ctype_digit($id))) {
            $assetId = (int) $id;
            $asset = MediaAsset::query()
                ->whereKey($assetId)
                ->where('user_id', $user->id)
                ->whereNull('post_id')
                ->first();
            if ($asset !== null) {
                $bannerUrl = Storage::disk($asset->disk)->url($asset->path);
            }
        }

        if ($bannerUrl === null) {
            $user->loadMissing('userSetting');
            $legacy = $user->userSetting?->banner_url;
            if (is_string($legacy) && $legacy !== '') {
                $bannerUrl = $legacy;
            }
        }

        $merged['banner_url'] = $bannerUrl;

        return $merged;
    }

    /**
     * Full merged theme for public profile (legacy user_setting + profile.theme_config).
     *
     * @return array<string, mixed>
     */
    public static function resolve(User $user): array
    {
        $user->loadMissing('profile', 'userSetting');

        $stored = [];
        if ($user->profile !== null && is_array($user->profile->theme_config)) {
            $stored = $user->profile->theme_config;
        }

        $merged = array_merge(self::defaults(), $stored);

        /** @var UserSetting|null $setting */
        $setting = $user->userSetting;
        if ($setting !== null) {
            if (! array_key_exists('link_color', $stored) && is_string($setting->theme_color) && $setting->theme_color !== '') {
                $merged['link_color'] = $setting->theme_color;
            }
            if (! array_key_exists('background_color', $stored) && is_string($setting->background_color) && $setting->background_color !== '') {
                $merged['background_color'] = $setting->background_color;
            }
            if (! array_key_exists('font_family', $stored) && is_string($setting->font_family) && $setting->font_family !== '') {
                $mapped = self::mapLegacyFontKey($setting->font_family);
                if ($mapped !== null) {
                    $merged['font_family'] = $mapped;
                }
            }
        }

        $merged['tagline'] = isset($merged['tagline']) && is_string($merged['tagline'])
            ? strip_tags($merged['tagline'])
            : '';

        $merged['enable_blink'] = ! empty($merged['enable_blink']);
        $merged['enable_marquee'] = ! empty($merged['enable_marquee']);
        $merged['onboarding_dismissed'] = ! empty($merged['onboarding_dismissed']);
        $merged['cursor_sparkles'] = ! empty($merged['cursor_sparkles']);
        $merged['show_top_friends'] = array_key_exists('show_top_friends', $merged)
            ? ! empty($merged['show_top_friends'])
            : true;

        $mk = $merged['mood_key'] ?? null;
        if (is_string($mk)) {
            $mk = strtolower(trim($mk));
            $merged['mood_key'] = in_array($mk, self::allowedMoodKeys(), true) ? $mk : null;
        } else {
            $merged['mood_key'] = null;
        }

        $ds = $merged['divider_style'] ?? 'none';
        $merged['divider_style'] = is_string($ds) && in_array(strtolower($ds), self::allowedDividerStyles(), true)
            ? strtolower($ds)
            : 'none';

        $tf = $merged['top_friend_user_ids'] ?? [];
        if (! is_array($tf)) {
            $tf = [];
        }
        $tf = array_values(array_unique(array_map(
            static fn ($x): int => is_numeric($x) ? (int) $x : 0,
            $tf,
        )));
        $tf = array_values(array_filter($tf, static fn (int $i): bool => $i > 0));
        $merged['top_friend_user_ids'] = array_slice($tf, 0, 8);

        $stamps = $merged['profile_stamps'] ?? [];
        if (! is_array($stamps)) {
            $stamps = [];
        }
        $cleanStamps = [];
        foreach ($stamps as $item) {
            if (! is_string($item) || count($cleanStamps) >= 10) {
                continue;
            }
            $u = trim($item);
            if ($u === '' || strlen($u) > 2048 || ! Str::startsWith(strtolower($u), 'https://')) {
                continue;
            }
            $cleanStamps[] = $u;
        }
        $merged['profile_stamps'] = $cleanStamps;

        $ascii = $merged['ascii_art'] ?? null;
        if (is_string($ascii)) {
            $stripped = strip_tags($ascii);
            $merged['ascii_art'] = $stripped === '' ? null : Str::limit($stripped, 1000, '');
        } else {
            $merged['ascii_art'] = null;
        }

        return self::withBannerUrl($user, $merged);
    }

    public static function mapLegacyFontKey(string $key): ?string
    {
        $map = [
            'arial' => 'Arial',
            'verdana' => 'Verdana',
            'tahoma' => 'Tahoma',
            'georgia' => 'Georgia',
            'mono' => 'Courier New',
            'comic-sans' => 'Comic Sans MS',
            'times' => 'Times New Roman',
            'trebuchet' => 'Trebuchet MS',
        ];

        $k = strtolower(trim($key));

        return $map[$k] ?? (in_array($key, self::allowedFonts(), true) ? $key : null);
    }

    public static function deleteBannerAssetIfOwned(User $user, ?int $assetId): void
    {
        if ($assetId === null || $assetId < 1) {
            return;
        }
        $asset = MediaAsset::query()
            ->whereKey($assetId)
            ->where('user_id', $user->id)
            ->whereNull('post_id')
            ->first();
        if ($asset === null) {
            return;
        }
        Storage::disk($asset->disk)->delete($asset->path);
        $asset->forceDelete();
    }
}
