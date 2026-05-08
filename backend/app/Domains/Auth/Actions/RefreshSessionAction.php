<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Models\RefreshToken;
use App\Models\User;
use Symfony\Component\HttpKernel\Exception\HttpException;

class RefreshSessionAction
{
    public function __construct(
        private readonly IssueTokenPairAction $issueTokenPair,
    ) {}

    /**
     * @return array{user: User, plain_access: string, plain_refresh: string}
     */
    public function execute(string $plainRefresh): array
    {
        $hash = hash('sha256', $plainRefresh);
        $row = RefreshToken::query()
            ->where('token_hash', $hash)
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->first();

        if (! $row) {
            throw new HttpException(401, 'Invalid refresh token.');
        }

        $row->forceFill(['revoked_at' => now()])->save();

        /** @var User $user */
        $user = $row->user()->firstOrFail();

        if ($user->isBannedEffective()) {
            throw new HttpException(403, 'Your account is banned.');
        }

        $pair = $this->issueTokenPair->execute($user);

        return [
            'user' => $user->load('profile'),
            'plain_access' => $pair['plain_access'],
            'plain_refresh' => $pair['plain_refresh'],
        ];
    }
}
