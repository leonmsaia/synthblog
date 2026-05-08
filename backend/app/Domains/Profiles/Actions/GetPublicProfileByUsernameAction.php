<?php

declare(strict_types=1);

namespace App\Domains\Profiles\Actions;

use App\Models\User;

class GetPublicProfileByUsernameAction
{
    public function execute(string $username): User
    {
        return User::query()
            ->where('username', $username)
            ->with(['profile', 'userSetting'])
            ->withCount([
                'followers',
                'favoriteUsers',
                'favoritedBy',
                'posts as posts_visible_count' => static fn ($query) => $query->where('posts.is_hidden', false),
                'receivedGuestbookEntries as guestbook_entries_visible_count' => static fn ($query) => $query->where('guestbook_entries.is_hidden', false),
            ])
            ->firstOrFail();
    }
}
