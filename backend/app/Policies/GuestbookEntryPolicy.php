<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\GuestbookEntry;
use App\Models\Profile;
use App\Models\User;

class GuestbookEntryPolicy
{
    /**
     * Profile owner may remove entries from their guestbook.
     */
    public function delete(User $user, GuestbookEntry $entry): bool
    {
        return Profile::query()
            ->where('id', $entry->profile_id)
            ->where('user_id', $user->id)
            ->exists();
    }
}
