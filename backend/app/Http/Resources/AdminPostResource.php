<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Post */
class AdminPostResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $attrs = $this->resource->getAttributes();

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'caption' => $this->caption,
            'posted_on' => $this->posted_on->toDateString(),
            'published_at' => $this->published_at?->toIso8601String(),
            'variants_generated' => (bool) ($attrs['variants_generated'] ?? false),
            'variants_failed' => (bool) ($attrs['variants_failed'] ?? false),
            'is_listed' => (bool) ($attrs['is_listed'] ?? true),
            'is_commentable' => (bool) ($attrs['is_commentable'] ?? true),
            'is_hidden' => (bool) ($attrs['is_hidden'] ?? false),
            'hidden_reason' => $attrs['hidden_reason'] ?? null,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
            'user' => new AdminUserResource($this->whenLoaded('user')),
        ];
    }
}
