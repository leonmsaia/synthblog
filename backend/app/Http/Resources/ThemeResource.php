<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Theme */
class ThemeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'config' => $this->config,
            'is_public' => (bool) $this->is_public,
            'created_at' => $this->created_at?->toIso8601String(),
            'author' => new PublicUserResource($this->whenLoaded('user')),
        ];
    }
}
