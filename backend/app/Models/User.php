<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['username', 'name', 'email', 'password', 'is_gold', 'is_admin', 'is_banned', 'banned_until', 'ban_reason', 'timezone', 'language', 'last_activity_seen_at'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_gold' => 'boolean',
            'is_admin' => 'boolean',
            'is_banned' => 'boolean',
            'banned_until' => 'datetime',
            'last_activity_seen_at' => 'datetime',
        ];
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    public function postDailyLimits(): HasMany
    {
        return $this->hasMany(PostDailyLimit::class);
    }

    public function profile(): HasOne
    {
        return $this->hasOne(Profile::class);
    }

    /**
     * @return HasMany<Theme, $this>
     */
    public function themes(): HasMany
    {
        return $this->hasMany(Theme::class);
    }

    public function userSetting(): HasOne
    {
        return $this->hasOne(UserSetting::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function activeSubscription(): ?Subscription
    {
        if ($this->relationLoaded('subscriptions')) {
            /** @var Collection<int, Subscription> $subscriptions */
            $subscriptions = $this->getRelation('subscriptions');

            return $subscriptions
                ->filter(fn (Subscription $subscription): bool => $subscription->status === 'active')
                ->filter(function (Subscription $subscription): bool {
                    return $subscription->current_period_end === null
                        || $subscription->current_period_end->greaterThanOrEqualTo(now());
                })
                ->sortByDesc(fn (Subscription $subscription): int => $subscription->current_period_end?->getTimestamp() ?? PHP_INT_MAX)
                ->first();
        }

        return $this->subscriptions()
            ->where('status', 'active')
            ->where(function ($query): void {
                $query->whereNull('current_period_end')
                    ->orWhere('current_period_end', '>=', now());
            })
            ->orderByDesc('current_period_end')
            ->orderByDesc('id')
            ->first();
    }

    public function currentPlanKey(): string
    {
        $subscription = $this->activeSubscription();

        if ($subscription !== null) {
            return (string) $subscription->plan_key;
        }

        // Backward-compatible fallback while legacy boolean still exists.
        return (bool) $this->getRawOriginal('is_gold', false) ? 'gold' : 'free';
    }

    public function isAdmin(): bool
    {
        return (bool) $this->is_admin;
    }

    /**
     * Active ban: flagged banned and either permanent (no end) or end still in the future.
     */
    public function isBannedEffective(): bool
    {
        if (! (bool) $this->is_banned) {
            return false;
        }

        $until = $this->banned_until;

        return $until === null || $until->isFuture();
    }

    public function isGold(): bool
    {
        return $this->currentPlanKey() === 'gold';
    }

    public function getIsGoldAttribute(): bool
    {
        return $this->isGold();
    }

    /**
     * Users this account follows (outgoing edges in the social graph).
     */
    public function following(): BelongsToMany
    {
        return $this->belongsToMany(
            self::class,
            'follows',
            'follower_id',
            'following_id',
        )->withTimestamps();
    }

    /**
     * Users who follow this account.
     */
    public function followers(): BelongsToMany
    {
        return $this->belongsToMany(
            self::class,
            'follows',
            'following_id',
            'follower_id',
        )->withTimestamps();
    }

    /**
     * Rows where this user marked another photolog as a favorite (outgoing).
     *
     * @return HasMany<Favorite, $this>
     */
    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class, 'user_id');
    }

    /**
     * Users this account has favorited (Fotolog-style starred contacts).
     *
     * @return BelongsToMany<User, $this>
     */
    public function favoriteUsers(): BelongsToMany
    {
        return $this->belongsToMany(
            self::class,
            'favorites',
            'user_id',
            'favorite_user_id',
        )->withTimestamps();
    }

    /**
     * Users who have favorited this photolog (incoming).
     *
     * @return BelongsToMany<User, $this>
     */
    public function favoritedBy(): BelongsToMany
    {
        return $this->belongsToMany(
            self::class,
            'favorites',
            'favorite_user_id',
            'user_id',
        )->withTimestamps();
    }

    /**
     * Guestbook entries received on this user's profile (via {@see Profile}).
     *
     * @return HasManyThrough<GuestbookEntry, Profile, $this>
     */
    public function receivedGuestbookEntries(): HasManyThrough
    {
        return $this->hasManyThrough(
            GuestbookEntry::class,
            Profile::class,
            'user_id',
            'profile_id',
            'id',
            'id',
        );
    }

    /**
     * Logged photolog page views (one row per counted visit).
     *
     * @return HasMany<ProfileVisit, $this>
     */
    public function profileVisits(): HasMany
    {
        return $this->hasMany(ProfileVisit::class, 'profile_user_id');
    }

    /**
     * Gravatar URL for public display (classic web avatar).
     */
    public function avatarUrl(int $size = 48): string
    {
        $email = strtolower(trim((string) $this->email));

        return 'https://www.gravatar.com/avatar/'.md5($email).'?s='.$size.'&d=identicon&r=g';
    }
}
