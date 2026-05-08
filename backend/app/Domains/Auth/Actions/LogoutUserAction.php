<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Models\RefreshToken;
use App\Models\User;

class LogoutUserAction
{
    public function execute(User $user, ?string $plainRefreshCookie = null): void
    {
        $user->tokens()->where('name', 'access')->delete();
        $user->currentAccessToken()?->delete();

        if (is_string($plainRefreshCookie) && $plainRefreshCookie !== '') {
            RefreshToken::query()
                ->where('user_id', $user->id)
                ->where('token_hash', hash('sha256', $plainRefreshCookie))
                ->update(['revoked_at' => now()]);
        }
    }
}
