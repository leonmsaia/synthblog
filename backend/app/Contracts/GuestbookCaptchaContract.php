<?php

declare(strict_types=1);

namespace App\Contracts;

use Illuminate\Http\Request;

/**
 * Optional captcha verification for guestbook POST (e.g. Turnstile, reCAPTCHA).
 * Bind a concrete implementation when {@see config('guestbook.captcha_enabled')} is true.
 */
interface GuestbookCaptchaContract
{
    public function validate(Request $request): void;
}
