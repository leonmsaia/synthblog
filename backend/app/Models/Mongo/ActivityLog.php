<?php

declare(strict_types=1);

namespace App\Models\Mongo;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

/**
 * Append-only style audit of user-visible actions (references MySQL rows by type + id, not FKs).
 */
class ActivityLog extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'activity_logs';

    protected $fillable = [
        'action',
        'target_type',
        'target_id',
        'actor_user_id',
        'request_id',
        'ip_address',
        'user_agent',
        'context',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'target_id' => 'integer',
            'actor_user_id' => 'integer',
            'context' => 'array',
            'metadata' => 'array',
        ];
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_user_id');
    }
}
