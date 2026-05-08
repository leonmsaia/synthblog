<?php

namespace App\Providers;

use App\Contracts\GuestbookCaptchaContract;
use App\Domains\Media\Services\MediaService;
use App\Models\Comment;
use App\Models\GuestbookEntry;
use App\Models\Post;
use App\Policies\CommentPolicy;
use App\Policies\GuestbookEntryPolicy;
use App\Policies\PostPolicy;
use App\Services\ActivityService;
use App\Services\Guestbook\NullGuestbookCaptcha;
use App\Services\Guestbook\TurnstileGuestbookCaptcha;
use App\Support\FeedCache;
use App\Support\Turnstile\TurnstileVerifier;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Queue\Events\JobFailed;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use RuntimeException;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(MediaService::class, fn () => MediaService::fromConfig());
        $this->app->singleton(ActivityService::class);
        $this->app->singleton(TurnstileVerifier::class);

        $this->app->bind(GuestbookCaptchaContract::class, function ($app): GuestbookCaptchaContract {
            if (config('turnstile.enabled')) {
                return new TurnstileGuestbookCaptcha($app->make(TurnstileVerifier::class));
            }

            return new NullGuestbookCaptcha;
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (! $this->app->runningUnitTests()) {
            $this->assertCriticalConfigPresent();
        }

        Event::listen(JobFailed::class, function (JobFailed $event): void {
            Log::error('Queue job failed after exhausting retries.', [
                'connection' => $event->connectionName,
                'queue' => $event->job->getQueue(),
                'job' => $event->job->resolveName(),
                'exception' => $event->exception::class,
                'message' => $event->exception->getMessage(),
            ]);
        });

        RateLimiter::for('api', function (Request $request) {
            /*
             * GET /api/auth/me is polled often; `throttle:api` runs before `auth:sanctum`, so key by IP.
             */
            if ($request->is('api/auth/me') && $request->isMethod('GET')) {
                return Limit::perMinute(300)->by('me:ip:'.$request->ip());
            }

            return Limit::perMinute(60)->by($request->ip());
        });

        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('register', function (Request $request) {
            return [
                Limit::perMinute(5)->by('register:min:'.$request->ip()),
                Limit::perHour(30)->by('register:hr:'.$request->ip()),
            ];
        });

        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(12)->by('login:min:'.$request->ip());
        });

        RateLimiter::for('refresh', function (Request $request) {
            return Limit::perMinute(45)->by('refresh:min:'.$request->ip());
        });

        RateLimiter::for('comments', function (Request $request) {
            $uid = (string) ($request->user()?->id ?? '0');

            return Limit::perMinute(20)->by('comments:'.$uid);
        });

        RateLimiter::for('favorites', function (Request $request) {
            $uid = (string) ($request->user()?->id ?? '0');

            return Limit::perMinute(30)->by('favorites:'.$uid);
        });

        RateLimiter::for('follows', function (Request $request) {
            $uid = (string) ($request->user()?->id ?? '0');

            return Limit::perMinute(25)->by('follows:'.$uid);
        });

        RateLimiter::for('guestbook_sign', function (Request $request) {
            $uid = (string) ($request->user()?->id ?? '0');

            return Limit::perMinute(8)->by('guestbook_sign:'.$uid);
        });

        RateLimiter::for('reports', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        RateLimiter::for('photolog_search', function (Request $request) {
            return Limit::perMinute(45)->by('photolog_search:'.$request->ip());
        });

        Gate::policy(Post::class, PostPolicy::class);
        Gate::policy(Comment::class, CommentPolicy::class);
        Gate::policy(GuestbookEntry::class, GuestbookEntryPolicy::class);

        Gate::before(function ($user, string $ability) {
            return $user instanceof \App\Models\User && $user->isAdmin() ? true : null;
        });

        Post::created(static function (): void {
            FeedCache::bump();
        });
    }

    /**
     * Fail fast when required environment-backed options are missing (production and local).
     */
    private function assertCriticalConfigPresent(): void
    {
        $filesystemDefault = (string) config('filesystems.default', '');
        if ($filesystemDefault === '') {
            throw new RuntimeException(
                'FILESYSTEM_DISK is not set or empty; set FILESYSTEM_DISK in the environment so config/filesystems default is defined.'
            );
        }

        $queueDefault = (string) config('queue.default', '');
        if ($queueDefault === '') {
            throw new RuntimeException(
                'QUEUE_CONNECTION is not set or empty; set QUEUE_CONNECTION so the default queue connection is defined.'
            );
        }

        $needsBucket = $filesystemDefault === 's3'
            || (string) config('posts.media_disk', '') === 's3';

        if ($needsBucket) {
            $bucket = config('filesystems.disks.s3.bucket');
            if ($bucket === null || $bucket === '') {
                throw new RuntimeException(
                    'AWS_BUCKET is required when FILESYSTEM_DISK or POST_MEDIA_DISK uses the s3 disk.'
                );
            }
        }
    }
}
