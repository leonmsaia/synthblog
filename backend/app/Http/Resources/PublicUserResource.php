<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class PublicUserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $this->resource->loadMissing('subscriptions');

        return [
            'id' => $user->id,
            'username' => $user->username,
            'name' => $user->name,
            'is_gold' => $user->isGold(),
            'avatar_url' => $user->avatarUrl(48),
        ];
    }
}
