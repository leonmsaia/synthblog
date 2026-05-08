<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Reports require authentication
    |--------------------------------------------------------------------------
    |
    | When true, POST /api/reports returns 401 without a valid Bearer token.
    | When false, guests may report; an optional token still sets reporter_user_id.
    |
    */
    'reports_require_auth' => (bool) env('MODERATION_REPORTS_REQUIRE_AUTH', false),

];
