<?php

declare(strict_types=1);

namespace App\Domains\Profiles\Actions;

use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Retro “user directory” lookup: partial match on username, public profiles only.
 */
class SearchPublicPhotologsByUsernameAction
{
    /**
     * @return Collection<int, User>
     */
    public function execute(string $query, int $limit = 25): Collection
    {
        $q = trim($query);
        if ($q === '') {
            return collect();
        }
        $q = mb_substr($q, 0, 64);
        $needle = '%'.addcslashes($q, '%_\\').'%';
        $limit = max(1, min(50, $limit));

        return User::query()
            ->select(['id', 'username', 'name', 'is_gold'])
            ->whereNull('deleted_at')
            ->where('is_banned', false)
            ->whereHas('profile', function ($p): void {
                $p->where('is_public', true);
            })
            ->where('username', 'like', $needle)
            ->orderBy('username')
            ->limit($limit)
            ->get();
    }
}
