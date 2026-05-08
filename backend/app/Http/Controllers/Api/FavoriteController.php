<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Favorites\Actions\FavoriteUserAction;
use App\Http\Controllers\Controller;
use App\Http\Resources\FavoriteUserResource;
use App\Models\Favorite;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class FavoriteController extends Controller
{
    /**
     * Users favorited by this profile (public).
     */
    public function index(string $username): JsonResponse
    {
        $owner = User::query()->where('username', $username)->firstOrFail();

        $users = $owner->favoriteUsers()
            ->whereNull('users.deleted_at')
            ->with('userSetting')
            ->orderByDesc('favorites.created_at')
            ->get();

        return FavoriteUserResource::collection($users)->response();
    }

    public function store(Request $request, string $username, FavoriteUserAction $action): Response
    {
        $actor = $request->user();
        $target = User::query()->where('username', $username)->firstOrFail();

        $action->execute($actor, $target);

        return response()->noContent();
    }

    public function destroy(Request $request, string $username): Response
    {
        $actor = $request->user();
        $target = User::query()->where('username', $username)->firstOrFail();

        Favorite::query()
            ->where('user_id', $actor->id)
            ->where('favorite_user_id', $target->id)
            ->delete();

        return response()->noContent();
    }
}
