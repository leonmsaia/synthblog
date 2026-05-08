<?php

return [

    'per_page_default' => max(1, (int) env('GUESTBOOK_PER_PAGE', 15)),

    'per_page_max' => max(1, (int) env('GUESTBOOK_PER_PAGE_MAX', 50)),

    /*
    | Max guestbook signatures per user within the decay window (anti-spam).
    */
    'rate_limit_attempts' => max(1, (int) env('GUESTBOOK_RATE_LIMIT_ATTEMPTS', 5)),

    /*
    | Seconds until the rate limit bucket resets (e.g. 600 = 10 minutes).
    */
    'rate_limit_decay_seconds' => max(60, (int) env('GUESTBOOK_RATE_LIMIT_DECAY', 600)),

    /*
    | When true, StoreGuestbookRequest delegates to the captcha validator binding.
    */
    'captcha_enabled' => (bool) env('GUESTBOOK_CAPTCHA_ENABLED', false),

];
