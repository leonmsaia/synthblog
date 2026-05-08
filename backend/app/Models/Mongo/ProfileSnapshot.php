<?php

declare(strict_types=1);

namespace App\Models\Mongo;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

/**
 * Historical capture of public profile state (MySQL profile_id + user_id).
 */
class ProfileSnapshot extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'profile_snapshots';

    protected $fillable = [
        'profile_id',
        'user_id',
        'reason',
        'snapshot',
    ];

    protected function casts(): array
    {
        return [
            'profile_id' => 'integer',
            'user_id' => 'integer',
            'snapshot' => 'array',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
