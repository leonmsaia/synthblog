<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Models\Comment;
use App\Models\GuestbookEntry;
use App\Models\Post;
use App\Models\Report;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class CreateReportAction
{
    public function execute(
        ?User $reporter,
        string $targetType,
        int $targetId,
        string $reason,
        ?string $message,
    ): Report {
        $this->assertTargetExists($targetType, $targetId);

        if ($reporter !== null && $targetType === 'user' && $reporter->id === $targetId) {
            throw ValidationException::withMessages([
                'target_id' => ['You cannot report your own account.'],
            ]);
        }

        return Report::query()->create([
            'reporter_user_id' => $reporter?->id,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'reason' => $reason,
            'message' => $message,
            'status' => Report::STATUS_PENDING,
            'created_at' => now(),
        ]);
    }

    private function assertTargetExists(string $targetType, int $targetId): void
    {
        $exists = match ($targetType) {
            'post' => Post::query()->whereKey($targetId)->exists(),
            'comment' => Comment::query()->whereKey($targetId)->exists(),
            'user' => User::query()->whereKey($targetId)->exists(),
            'guestbook_entry' => GuestbookEntry::query()->whereKey($targetId)->exists(),
            default => false,
        };

        if (! $exists) {
            throw ValidationException::withMessages([
                'target_id' => ['The selected target does not exist.'],
            ]);
        }
    }
}
