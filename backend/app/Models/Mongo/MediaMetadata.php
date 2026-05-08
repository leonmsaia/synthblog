<?php

declare(strict_types=1);

namespace App\Models\Mongo;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

/**
 * Rich, schema-flexible metadata for a MySQL media_assets row (EXIF, variants, processing pipeline output).
 */
class MediaMetadata extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'media_metadata';

    protected $fillable = [
        'media_asset_id',
        'user_id',
        'payload',
    ];

    protected function casts(): array
    {
        return [
            'media_asset_id' => 'integer',
            'user_id' => 'integer',
            'payload' => 'array',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
