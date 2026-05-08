<?php

declare(strict_types=1);

namespace App\Domains\Guestbook\Actions;

use App\Models\GuestbookEntry;
use App\Models\User;
use App\Services\ActivityService;
use App\Support\ActivityType;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class CreateGuestbookEntryAction
{
    public function __construct(
        private readonly ActivityService $activityService,
    ) {}

    public function execute(string $profileOwnerUsername, User $author, string $body): GuestbookEntry
    {
        $key = sprintf('guestbook:sign:%d', $author->id);
        $maxAttempts = (int) config('guestbook.rate_limit_attempts', 5);
        $decaySeconds = (int) config('guestbook.rate_limit_decay_seconds', 600);

        $created = RateLimiter::attempt(
            $key,
            $maxAttempts,
            function () use ($profileOwnerUsername, $author, $body): GuestbookEntry {
                return $this->createEntry($profileOwnerUsername, $author, $body);
            },
            $decaySeconds
        );

        if ($created === false) {
            $seconds = RateLimiter::availableIn($key);

            throw ValidationException::withMessages([
                'body' => [
                    __('Demasiadas firmas en el guestbook. Vuelve a intentarlo en :seconds s.', [
                        'seconds' => $seconds,
                    ]),
                ],
            ]);
        }

        return $created;
    }

    private function createEntry(string $profileOwnerUsername, User $author, string $body): GuestbookEntry
    {
        $owner = User::query()->where('username', $profileOwnerUsername)->firstOrFail();

        if ($owner->id === $author->id) {
            throw ValidationException::withMessages([
                'body' => [__('No puedes firmar tu propio guestbook.')],
            ]);
        }

        $profile = $owner->profile()->firstOrFail();

        $entry = GuestbookEntry::query()->create([
            'profile_id' => $profile->id,
            'author_user_id' => $author->id,
            'body' => $body,
        ]);

        $entry->load('author');

        $this->activityService->log(
            $author,
            ActivityType::GUESTBOOK_SIGNED,
            $entry,
            $owner,
            [
                'guestbook_entry_id' => $entry->id,
                'profile_username' => $owner->username,
            ],
        );

        return $entry;
    }
}
