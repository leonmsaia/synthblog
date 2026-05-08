<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domains\Posts\Services\DailyPostLimitService;
use App\Domains\Profiles\Services\OnboardingPresenter;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $this->resource->loadMissing('subscriptions');
        $dailyPostLimit = app(DailyPostLimitService::class)->maxPostsPerDay($user);

        return [
            'id' => $user->id,
            'username' => $user->username,
            'name' => $user->name,
            'email' => $user->email,
            'is_admin' => $user->isAdmin(),
            'is_banned' => (bool) $user->is_banned,
            'is_gold' => $user->isGold(),
            'max_posts_per_day' => $dailyPostLimit,
            'timezone' => $user->timezone,
            'language' => is_string($user->language) && $user->language !== '' ? $user->language : 'en',
            'profile' => $this->whenLoaded('profile', fn () => new ProfileResource($user->profile)),
            'onboarding' => $this->when(
                $user->relationLoaded('profile'),
                fn () => OnboardingPresenter::forUser($user),
            ),
        ];
    }
}
