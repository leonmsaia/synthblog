<?php

/**
 * Stateless API (JSON). Prefix "/api" is applied by the framework.
 */

use App\Http\Controllers\Api\Admin\AdminMediaController;
use App\Http\Controllers\Api\Admin\AdminModerationContentController;
use App\Http\Controllers\Api\Admin\AdminPostController;
use App\Http\Controllers\Api\Admin\AdminReportController;
use App\Http\Controllers\Api\Admin\AdminSystemController;
use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\Admin\AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\ExploreController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\FollowController;
use App\Http\Controllers\Api\GuestbookController;
use App\Http\Controllers\Api\PostController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\QueueHealthController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ThemeController;
use App\Http\Controllers\Api\UserSettingsController;
use App\Models\MediaAsset;
use App\Models\Post;
use App\Models\User;
use Illuminate\Support\Facades\Route;

Route::bind('targetUser', function (string $value): User {
    return User::query()->withTrashed()->whereKey($value)->firstOrFail();
});

Route::bind('adminPost', function (string $value): Post {
    return Post::query()->withTrashed()->whereKey($value)->firstOrFail();
});

Route::bind('adminMedia', function (string $value): MediaAsset {
    return MediaAsset::query()->withTrashed()->whereKey($value)->firstOrFail();
});

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'service' => 'synthblog-api',
    ]);
});

Route::get('/health/queue', QueueHealthController::class);

Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:register');
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/auth/refresh', [AuthController::class, 'refresh'])->middleware('throttle:refresh');

Route::get('/profiles/search', [ProfileController::class, 'searchPhotologs'])
    ->middleware('throttle:photolog_search');
Route::get('/profiles/{username}', [ProfileController::class, 'show']);
Route::get('/profiles/{username}/favorites', [FavoriteController::class, 'index']);
Route::get('/profiles/{username}/guestbook', [GuestbookController::class, 'index']);
Route::get('/users/{username}/posts', [PostController::class, 'indexByUser']);
Route::get('/posts/{post}', [PostController::class, 'show']);
Route::get('/explore/latest', [ExploreController::class, 'latest']);
Route::get('/explore/popular', [ExploreController::class, 'popular']);
Route::get('/explore/featured', [ExploreController::class, 'featured']);
Route::get('/explore/random-profile', [ExploreController::class, 'randomProfile']);

Route::get('/themes', [ThemeController::class, 'index']);
Route::get('/themes/{theme}', [ThemeController::class, 'show'])->whereNumber('theme');

Route::post('/reports', [ReportController::class, 'store'])
    ->middleware(['throttle:reports', 'optional.sanctum', 'reports.auth']);

Route::middleware(['auth:sanctum', 'not_banned'])->group(function () {
    /*
     * /auth/me is polled by the SPA nav; keep it outside throttle:auth (5/min).
     * Looser limit for this path is defined on the shared `api` limiter (AppServiceProvider).
     */
    Route::get('/auth/me', [AuthController::class, 'me']);

    Route::get('/settings', [UserSettingsController::class, 'show']);
    Route::patch('/settings', [UserSettingsController::class, 'update']);
    Route::post('/profile/banner', [ProfileController::class, 'storeBanner']);
    Route::post('/profile/theme-background', [ProfileController::class, 'storeThemeBackground']);

    Route::middleware('throttle:auth')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::patch('/profile', [ProfileController::class, 'update']);
        Route::post('/themes', [ThemeController::class, 'store']);
        Route::post('/themes/{theme}/apply', [ThemeController::class, 'apply'])->whereNumber('theme');
    });

    Route::post('/posts', [PostController::class, 'store']);
    Route::delete('/posts/{post}', [PostController::class, 'destroy']);

    Route::post('/posts/{post}/comments', [CommentController::class, 'store'])->middleware('throttle:comments');
    Route::delete('/comments/{comment}', [CommentController::class, 'destroy']);

    Route::post('/profiles/{username}/guestbook', [GuestbookController::class, 'store'])->middleware('throttle:guestbook_sign');
    Route::delete('/profiles/{username}/guestbook/{guestbookEntry}', [GuestbookController::class, 'destroy']);

    /** Shorter alias (same controller + response as `/profiles/{username}/guestbook`). */
    Route::post('/guestbook/{username}', [GuestbookController::class, 'store'])->middleware('throttle:guestbook_sign');
    Route::delete('/guestbook/{username}/{guestbookEntry}', [GuestbookController::class, 'destroy']);

    Route::post('/users/{username}/follow', [FollowController::class, 'store'])->middleware('throttle:follows');
    Route::delete('/users/{username}/follow', [FollowController::class, 'destroy']);

    Route::post('/favorites/{username}', [FavoriteController::class, 'store'])->middleware('throttle:favorites');
    Route::delete('/favorites/{username}', [FavoriteController::class, 'destroy']);

    Route::get('/feed/favorites', [ExploreController::class, 'favoritesFeed']);
    Route::get('/feed', [ExploreController::class, 'feed']);
    Route::get('/activity/unread-count', [ActivityController::class, 'unreadCount']);
    Route::post('/activity/mark-seen', [ActivityController::class, 'markSeen']);
    Route::get('/activity', [ActivityController::class, 'index']);
});

Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::get('/users/{id}', [AdminUserController::class, 'show'])->whereNumber('id');
    Route::patch('/users/{targetUser}', [AdminUserController::class, 'update']);
    Route::patch('/users/{targetUser}/ban', [AdminUserController::class, 'ban']);
    Route::patch('/users/{targetUser}/unban', [AdminUserController::class, 'unban']);
    Route::delete('/users/{id}', [AdminUserController::class, 'destroy'])->whereNumber('id');

    Route::get('/reports', [AdminReportController::class, 'index']);
    Route::patch('/reports/{report}/review', [AdminReportController::class, 'review']);
    Route::patch('/reports/{report}/dismiss', [AdminReportController::class, 'dismiss']);

    Route::get('/posts', [AdminPostController::class, 'index']);
    Route::get('/posts/{id}', [AdminPostController::class, 'show'])->whereNumber('id');
    Route::patch('/posts/{adminPost}', [AdminPostController::class, 'update']);
    Route::patch('/posts/{adminPost}/hide', [AdminPostController::class, 'hide']);
    Route::patch('/posts/{adminPost}/unhide', [AdminPostController::class, 'unhide']);
    Route::delete('/posts/{adminPost}', [AdminPostController::class, 'destroy']);

    Route::patch('/comments/{comment}/hide', [AdminModerationContentController::class, 'hideComment']);
    Route::patch('/comments/{comment}/unhide', [AdminModerationContentController::class, 'unhideComment']);
    Route::patch('/guestbook-entries/{guestbookEntry}/hide', [AdminModerationContentController::class, 'hideGuestbookEntry']);
    Route::patch('/guestbook-entries/{guestbookEntry}/unhide', [AdminModerationContentController::class, 'unhideGuestbookEntry']);

    Route::get('/media', [AdminMediaController::class, 'index']);
    Route::delete('/media/{adminMedia}', [AdminMediaController::class, 'destroy']);
    Route::post('/media/cleanup-orphans', [AdminMediaController::class, 'cleanupOrphans']);

    Route::get('/system/health', [AdminSystemController::class, 'health']);
    Route::get('/system/queue', [AdminSystemController::class, 'queue']);
    Route::post('/system/cache/clear', [AdminSystemController::class, 'clearCache']);
    Route::post('/system/media/regenerate', [AdminSystemController::class, 'regenerateMedia']);
});
