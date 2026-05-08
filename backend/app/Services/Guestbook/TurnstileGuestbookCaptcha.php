<?php

declare(strict_types=1);

namespace App\Services\Guestbook;

use App\Contracts\GuestbookCaptchaContract;
use App\Support\Turnstile\TurnstileVerifier;
use Illuminate\Http\Request;

/**
 * Guestbook POST verification via Turnstile (token in `captcha_token` or `turnstile_token`).
 */
final class TurnstileGuestbookCaptcha implements GuestbookCaptchaContract
{
    public function __construct(
        private readonly TurnstileVerifier $turnstile,
    ) {}

    public function validate(Request $request): void
    {
        if (! config('turnstile.enabled')) {
            return;
        }

        $raw = $request->input('captcha_token') ?? $request->input('turnstile_token');
        $token = is_string($raw) ? $raw : null;
        $this->turnstile->assertValid($token, $request->ip());
    }
}
