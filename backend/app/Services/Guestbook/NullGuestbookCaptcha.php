<?php

declare(strict_types=1);

namespace App\Services\Guestbook;

use App\Contracts\GuestbookCaptchaContract;
use Illuminate\Http\Request;

/**
 * No-op captcha (default). Replace binding when enabling real captcha.
 */
class NullGuestbookCaptcha implements GuestbookCaptchaContract
{
    public function validate(Request $request): void
    {
        //
    }
}
