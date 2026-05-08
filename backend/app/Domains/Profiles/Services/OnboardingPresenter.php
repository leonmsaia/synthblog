<?php

declare(strict_types=1);

namespace App\Domains\Profiles\Services;

use App\Models\GuestbookEntry;
use App\Models\User;

/**
 * First-session checklist for closed alpha (tips panel, not a wizard).
 */
final class OnboardingPresenter
{
    /**
     * @return array{dismissed: bool, checklist: array<string, bool>, completed: int, total: int}
     */
    public static function forUser(User $user): array
    {
        $user->loadMissing('profile');
        $resolved = ProfileThemeResolver::resolve($user);
        $dismissed = ! empty($resolved['onboarding_dismissed']);

        $tagline = isset($resolved['tagline']) && is_string($resolved['tagline'])
            ? trim($resolved['tagline'])
            : '';

        $themeTouched = self::themeLooksCustomized($resolved);

        $checklist = [
            'first_photo' => $user->posts()->exists(),
            'customize_theme' => $themeTouched,
            'favorites' => $user->favorites()->exists(),
            'guestbook' => GuestbookEntry::query()->where('author_user_id', $user->id)->exists(),
            'tagline' => $tagline !== '',
        ];

        $completed = count(array_filter($checklist));

        return [
            'dismissed' => $dismissed,
            'checklist' => $checklist,
            'completed' => $completed,
            'total' => count($checklist),
        ];
    }

    /**
     * @param  array<string, mixed>  $resolved
     */
    private static function themeLooksCustomized(array $resolved): bool
    {
        $defaults = ProfileThemeResolver::defaults();
        if (($resolved['background_type'] ?? 'color') !== ($defaults['background_type'] ?? 'color')) {
            return true;
        }
        if (! empty($resolved['background_image_url']) && is_string($resolved['background_image_url'])) {
            return true;
        }
        if (($resolved['background_color'] ?? '') !== ($defaults['background_color'] ?? '')
            && ($resolved['background_color'] ?? '') !== '') {
            return true;
        }
        if (($resolved['link_color'] ?? '') !== ($defaults['link_color'] ?? '')) {
            return true;
        }
        if (($resolved['font_family'] ?? '') !== ($defaults['font_family'] ?? '')) {
            return true;
        }

        return false;
    }
}
