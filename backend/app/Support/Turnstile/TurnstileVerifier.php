<?php

declare(strict_types=1);

namespace App\Support\Turnstile;

use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

/**
 * Verifies a Turnstile token with Cloudflare (one HTTP round-trip per submission).
 */
final class TurnstileVerifier
{
    private const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

    public function assertValid(?string $responseToken, ?string $remoteIp): void
    {
        if (! config('turnstile.enabled')) {
            return;
        }

        $secret = (string) config('turnstile.secret_key');
        if ($secret === '') {
            throw ValidationException::withMessages([
                'turnstile_token' => [__('Turnstile is enabled but TURNSTILE_SECRET_KEY is not set.')],
            ]);
        }

        if (! is_string($responseToken) || $responseToken === '') {
            throw ValidationException::withMessages([
                'turnstile_token' => [__('Please complete the verification challenge.')],
            ]);
        }

        try {
            $res = Http::asForm()
                ->timeout(10)
                ->connectTimeout(5)
                ->post(self::VERIFY_URL, array_filter([
                    'secret' => $secret,
                    'response' => $responseToken,
                    'remoteip' => $remoteIp !== null && $remoteIp !== '' ? $remoteIp : null,
                ]));
        } catch (\Throwable) {
            throw ValidationException::withMessages([
                'turnstile_token' => [__('Verification service unavailable. Try again shortly.')],
            ]);
        }

        if (! $res->successful()) {
            throw ValidationException::withMessages([
                'turnstile_token' => [__('Verification failed.')],
            ]);
        }

        /** @var array{success?: bool, 'error-codes'?: list<string>} $json */
        $json = $res->json();
        if (! empty($json['success'])) {
            return;
        }

        throw ValidationException::withMessages([
            'turnstile_token' => [__('Verification rejected.')],
        ]);
    }
}
