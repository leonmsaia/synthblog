<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PostDailyLimit extends Model
{
    protected $table = 'post_daily_limits';

    protected $fillable = [
        'user_id',
        'limit_date',
        'posts_count',
    ];

    protected function casts(): array
    {
        return [
            'limit_date' => 'date',
            'posts_count' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
