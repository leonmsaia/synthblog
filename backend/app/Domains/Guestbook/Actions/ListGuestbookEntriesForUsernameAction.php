<?php

declare(strict_types=1);

namespace App\Domains\Guestbook\Actions;

use App\Models\GuestbookEntry;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ListGuestbookEntriesForUsernameAction
{
    /**
     * @return LengthAwarePaginator<int, GuestbookEntry>
     */
    public function execute(string $username, ?int $perPage = null): LengthAwarePaginator
    {
        $perPage ??= (int) config('guestbook.per_page_default', 15);

        return $this->paginate($username, $perPage);
    }

    /**
     * @return LengthAwarePaginator<int, GuestbookEntry>
     */
    private function paginate(string $username, int $perPage): LengthAwarePaginator
    {
        $user = User::query()->where('username', $username)->firstOrFail();

        $profile = $user->profile()->firstOrFail();

        return GuestbookEntry::query()
            ->where('profile_id', $profile->id)
            ->where('is_hidden', false)
            ->with('author')
            ->orderByDesc('created_at')
            ->paginate($perPage);
    }
}
