<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class MediaAsset extends Model
{
    /** @use HasFactory<\Database\Factories\MediaAssetFactory> */
    use HasFactory, SoftDeletes;

    public const VARIANT_ORIGINAL = 'original';

    public const VARIANT_THUMB = 'thumb';

    public const VARIANT_MEDIUM = 'medium';

    protected $fillable = [
        'user_id',
        'post_id',
        'variant',
        'disk',
        'path',
        'mime_type',
        'byte_size',
        'width',
        'height',
        'aspect_ratio',
        'orientation',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'byte_size' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
            'aspect_ratio' => 'float',
            'metadata' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }
}
