<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\GuestbookEntry;
use App\Models\User;

class UnhideGuestbookEntryAction
{
    public function execute(User $actor, GuestbookEntry $entry): GuestbookEntry
    {
        $entry->forceFill(['is_hidden' => false])->save();

        AdminAudit::log($actor, 'moderation_unhide_guestbook_entry', 'guestbook_entry', $entry->id);

        return $entry->fresh();
    }
}
