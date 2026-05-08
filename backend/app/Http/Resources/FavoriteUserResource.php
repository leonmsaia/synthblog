<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class FavoriteUserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $this->resource;
        $user->loadMissing('userSetting');
        $avatar = $user->userSetting?->avatar_url;

        return [
            'id' => $user->id,
            'username' => $user->username,
            'avatar_url' => is_string($avatar) && $avatar !== '' ? $avatar : $user->avatarUrl(50),
            'photolog_url' => '/'.$user->username,
        ];
    }
}
