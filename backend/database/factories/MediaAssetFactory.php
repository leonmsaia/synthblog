<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\MediaAsset;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MediaAsset>
 */
class MediaAssetFactory extends Factory
{
    protected $model = MediaAsset::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'post_id' => null,
            'variant' => MediaAsset::VARIANT_ORIGINAL,
            'disk' => 'public',
            'path' => 'posts/1/'.fake()->uuid().'_orig.jpg',
            'mime_type' => 'image/jpeg',
            'byte_size' => 1024,
            'width' => 640,
            'height' => 480,
            'aspect_ratio' => 640 / 480,
            'orientation' => 'landscape',
        ];
    }
}
