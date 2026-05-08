<?php

/**
 * Web routes. The public SPA lives in the Next.js app; this API project exposes JSON under "/api".
 */

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'message' => 'Synthblog API — use /api/health for a JSON health check.',
    ]);
});
