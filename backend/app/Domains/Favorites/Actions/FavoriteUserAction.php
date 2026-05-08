<?php

declare(strict_types=1);

namespace App\Domains\Favorites\Actions;

use App\Models\Favorite;
use App\Models\User;
use App\Services\ActivityService;
use App\Support\ActivityType;
use Illuminate\Validation\ValidationException;

class FavoriteUserAction
{
    public function __construct(
        private readonly ActivityService $activityService,
    ) {}

    public function execute(User $actor, User $target): void
    {
        if ($actor->id === $target->id) {
            throw ValidationException::withMessages([
                'username' => [__('No puedes añadir tu propio photolog a favoritos.')],
            ]);
        }

        $favorite = Favorite::query()->firstOrCreate([
            'user_id' => $actor->id,
            'favorite_user_id' => $target->id,
        ]);

        if ($favorite->wasRecentlyCreated) {
            $this->activityService->log(
                $actor,
                ActivityType::FAVORITED,
                $favorite,
                $target,
                [
                    'favorited_username' => $target->username,
                ],
            );
        }
    }
}
