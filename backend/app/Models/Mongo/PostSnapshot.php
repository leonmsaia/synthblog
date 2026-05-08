<?php

declare(strict_types=1);

namespace App\Models\Mongo;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

/**
 * Point-in-time copy of a post row (MySQL post_id) for history / replay / moderation context.
 *
 * @property array<string, mixed>|null $metadata
 */
class PostSnapshot extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'post_snapshots';

    protected $fillable = [
        'post_id',
        'user_id',
        'caption',
        'metadata',
        'reason',
        'snapshot',
    ];

    protected function casts(): array
    {
        return [
            'post_id' => 'integer',
            'user_id' => 'integer',
            'snapshot' => 'array',
            'metadata' => 'array',
        ];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
