<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\PostFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Post extends Model
{
    /** @use HasFactory<PostFactory> */
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'posted_on',
        'caption',
        'photolog_extras',
        'published_at',
        'is_listed',
        'is_commentable',
        'is_hidden',
        'hidden_reason',
    ];

    protected function casts(): array
    {
        return [
            'posted_on' => 'date',
            'photolog_extras' => 'array',
            'published_at' => 'datetime',
            'variants_generated' => 'boolean',
            'variants_failed' => 'boolean',
            'is_listed' => 'boolean',
            'is_commentable' => 'boolean',
            'is_hidden' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    public function mediaAssets(): HasMany
    {
        return $this->hasMany(MediaAsset::class);
    }
}
