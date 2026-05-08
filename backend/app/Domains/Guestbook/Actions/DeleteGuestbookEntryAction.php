<?php

declare(strict_types=1);

namespace App\Domains\Guestbook\Actions;

use App\Models\GuestbookEntry;

class DeleteGuestbookEntryAction
{
    public function execute(GuestbookEntry $entry): void
    {
        $entry->delete();
    }
}
