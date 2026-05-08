<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\MediaAsset */
class AdminMediaAssetResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'post_id' => $this->post_id,
            'path' => $this->path,
            'disk' => $this->disk,
            'variant' => $this->variant,
            'size' => $this->byte_size,
            'mime_type' => $this->mime_type,
            'width' => $this->width,
            'height' => $this->height,
            'created_at' => $this->created_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
            'user' => new AdminUserResource($this->whenLoaded('user')),
            'post' => $this->whenLoaded('post', fn () => [
                'id' => $this->post?->id,
                'deleted_at' => $this->post?->deleted_at?->toIso8601String(),
            ]),
        ];
    }
}
