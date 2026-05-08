<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\GuestbookEntry;
use App\Models\User;

class HideGuestbookEntryAction
{
    public function execute(User $actor, GuestbookEntry $entry, ?string $reason): GuestbookEntry
    {
        $entry->forceFill(['is_hidden' => true])->save();

        AdminAudit::log($actor, 'moderation_hide_guestbook_entry', 'guestbook_entry', $entry->id, array_filter([
            'reason' => $reason,
        ]));

        return $entry->fresh();
    }
}
