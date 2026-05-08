<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\MediaAsset;
use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Post */
class PostResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        if (! $this->relationLoaded('mediaAssets')) {
            $this->resource->loadMissing('mediaAssets');
        }
        $assets = $this->mediaAssets;

        $pick = function (string $variant) use ($assets): ?MediaAsset {
            $match = $assets->firstWhere('variant', $variant);
            if ($match !== null) {
                return $match;
            }
            if ($variant === MediaAsset::VARIANT_ORIGINAL) {
                return $assets->first(fn (MediaAsset $m): bool => $m->variant === null || $m->variant === '')
                    ?? $assets->first();
            }

            return null;
        };

        $url = static function (?MediaAsset $asset): ?string {
            if ($asset === null) {
                return null;
            }

            return Storage::disk($asset->disk)->url($asset->path);
        };

        $original = $pick(MediaAsset::VARIANT_ORIGINAL);
        $imageUrl = $url($original);
        $thumbAsset = $pick(MediaAsset::VARIANT_THUMB);
        $imageThumbUrl = $url($thumbAsset);
        $mediumAsset = $pick(MediaAsset::VARIANT_MEDIUM);
        $imageMediumUrl = $url($mediumAsset);

        $blurDataUrl = null;
        foreach ([$thumbAsset, $original] as $blurSource) {
            if ($blurSource !== null && is_array($blurSource->metadata)) {
                $blur = $blurSource->metadata['blur_data_url'] ?? null;
                if (is_string($blur) && $blur !== '') {
                    $blurDataUrl = $blur;
                    break;
                }
            }
        }

        $attrs = $this->resource->getAttributes();

        $extras = $this->photolog_extras;
        if (! is_array($extras) || $extras === []) {
            $extras = null;
        }

        return [
            'id' => $this->id,
            'caption' => $this->caption,
            'photolog_extras' => $extras,
            'posted_on' => $this->posted_on->toDateString(),
            'published_at' => $this->published_at?->toIso8601String(),
            'is_listed' => (bool) ($attrs['is_listed'] ?? true),
            'is_commentable' => (bool) ($attrs['is_commentable'] ?? true),
            'is_hidden' => (bool) ($attrs['is_hidden'] ?? false),
            'image_url' => $imageUrl,
            'image_thumb_url' => $imageThumbUrl,
            'image_medium_url' => $imageMediumUrl,
            'blur_data_url' => $blurDataUrl,
            'variants_generated' => (bool) ($attrs['variants_generated'] ?? true),
            'variants_failed' => (bool) ($attrs['variants_failed'] ?? false),
            'image_width' => $original?->width,
            'image_height' => $original?->height,
            'image_thumb_width' => $thumbAsset?->width,
            'image_thumb_height' => $thumbAsset?->height,
            'image_medium_width' => $mediumAsset?->width,
            'image_medium_height' => $mediumAsset?->height,
            'aspect_ratio' => $original?->aspect_ratio,
            'orientation' => $original?->orientation,
            'user' => new PublicUserResource($this->whenLoaded('user')),
            'comments_count' => array_key_exists('comments_count', $attrs)
                ? (int) $this->comments_count
                : $this->whenCounted('comments'),
            'is_favorite' => $this->when(
                array_key_exists('is_favorite', $attrs),
                ((int) $this->resource->is_favorite) === 1,
            ),
            'comments' => CommentResource::collection($this->whenLoaded('comments')),
        ];
    }
}
