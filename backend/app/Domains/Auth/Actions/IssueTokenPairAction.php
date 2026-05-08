<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Models\RefreshToken;
use App\Models\User;

class IssueTokenPairAction
{
    /**
     * @return array{plain_access: string, plain_refresh: string}
     */
    public function execute(User $user): array
    {
        $user->tokens()->where('name', 'access')->delete();

        $accessTtl = max(1, (int) config('auth_cookies.access_ttl_minutes', 15));
        $access = $user->createToken('access', ['*'], now()->addMinutes($accessTtl));

        $plainRefresh = bin2hex(random_bytes(32));
        $refreshDays = max(1, (int) config('auth_cookies.refresh_ttl_days', 7));

        RefreshToken::query()->create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainRefresh),
            'expires_at' => now()->addDays($refreshDays),
        ]);

        return [
            'plain_access' => $access->plainTextToken,
            'plain_refresh' => $plainRefresh,
        ];
    }
}
