<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Authenticated feed cache (disabled)
    |--------------------------------------------------------------------------
    |
    | Previously cached full post ID lists per viewer (memory hazard). Kept for
    | future bounded strategies only. Must stay 0 until reimplemented safely.
    |
    */
    'cache_ttl' => max(0, (int) env('FEED_CACHE_TTL', 0)),

    'cache_store' => env('FEED_CACHE_STORE', 'redis'),

];
