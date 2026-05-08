<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProfileVisit extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'profile_user_id',
        'visitor_user_id',
        'ip_hash',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function profileUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'profile_user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function visitorUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'visitor_user_id');
    }
}
