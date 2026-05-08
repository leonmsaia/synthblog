<?php

declare(strict_types=1);

namespace App\Models\Mongo;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

/**
 * Immutable log of moderation decisions (optionally links to a MySQL reports.id).
 */
class ModerationEvent extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'moderation_events';

    protected $fillable = [
        'report_id',
        'action',
        'moderator_user_id',
        'target_type',
        'target_id',
        'details',
    ];

    protected function casts(): array
    {
        return [
            'report_id' => 'integer',
            'moderator_user_id' => 'integer',
            'target_id' => 'integer',
            'details' => 'array',
        ];
    }

    public function moderator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderator_user_id');
    }
}
