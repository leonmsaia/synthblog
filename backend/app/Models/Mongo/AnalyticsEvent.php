<?php

declare(strict_types=1);

namespace App\Models\Mongo;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

/**
 * High-volume analytics / product event (ingested alongside or instead of a warehouse export).
 */
class AnalyticsEvent extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'analytics_events';

    protected $fillable = [
        'name',
        'user_id',
        'anonymous_id',
        'session_id',
        'properties',
        'occurred_at',
    ];

    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'properties' => 'array',
            'occurred_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
