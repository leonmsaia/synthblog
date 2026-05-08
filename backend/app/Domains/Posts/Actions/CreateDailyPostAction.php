<?php

declare(strict_types=1);

namespace App\Domains\Posts\Actions;

use App\Domains\Media\Services\MediaService;
use App\Domains\Posts\Services\DailyPostLimitService;
use App\Services\ActivityService;
use App\Support\ActivityType;
use App\Exceptions\DailyPostLimitExceededException;
use App\Jobs\GenerateMediaVariantsJob;
use App\Models\MediaAsset;
use App\Models\Mongo\ActivityLog;
use App\Models\Mongo\PostSnapshot;
use App\Models\Post;
use App\Domains\Posts\Services\PhotologExtrasSanitizer;
use App\Models\PostDailyLimit;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

/**
 * Creates a post and updates the per-day counter under a cache lock + DB transaction.
 */
class CreateDailyPostAction
{
    public function __construct(
        private readonly DailyPostLimitService $limitService,
        private readonly MediaService $mediaService,
        private readonly ActivityService $activityService,
    ) {}

    /**
     * @param  array{caption?: string|null, published_at?: string|null, photolog_extras?: array<string, mixed>|null}  $data
     */
    public function execute(User $user, array $data, UploadedFile $image): Post
    {
        $publishedAt = isset($data['published_at'])
            ? Carbon::parse($data['published_at'], $this->limitService->timezoneForUser($user))
            : Carbon::now($this->limitService->timezoneForUser($user));

        $postedOn = $this->limitService->localDateForUser($user, $publishedAt);

        $lock = Cache::lock(
            $this->limitService->lockKey($user, $postedOn),
            (int) config('posts.daily_post_lock_ttl', 15),
        );

        try {
            $lock->block((int) config('posts.daily_post_lock_wait', 5));
        } catch (LockTimeoutException) {
            throw new TooManyRequestsHttpException(
                'Unable to confirm daily post allowance right now. Please try again.',
            );
        }

        try {
            $post = DB::transaction(function () use ($user, $data, $publishedAt, $postedOn, $image) {
                $limit = $this->limitService->maxPostsPerDay($user);

                $daily = PostDailyLimit::query()
                    ->where('user_id', $user->id)
                    ->where('limit_date', $postedOn)
                    ->lockForUpdate()
                    ->first();

                $count = $daily?->posts_count ?? 0;

                if ($count >= $limit) {
                    throw new DailyPostLimitExceededException($postedOn, $limit);
                }

                $post = Post::query()->create([
                    'user_id' => $user->id,
                    'posted_on' => $postedOn,
                    'caption' => $data['caption'] ?? null,
                    'photolog_extras' => PhotologExtrasSanitizer::sanitize($data['photolog_extras'] ?? null),
                    'published_at' => $publishedAt->utc(),
                ]);

                if ($daily === null) {
                    PostDailyLimit::query()->create([
                        'user_id' => $user->id,
                        'limit_date' => $postedOn,
                        'posts_count' => 1,
                    ]);
                } else {
                    $daily->increment('posts_count');
                }

                $original = $this->mediaService->storePostOriginalOnly($user, $post, $image);
                GenerateMediaVariantsJob::dispatch($original->id);

                return $post->load(['user', 'mediaAssets']);
            });

            $this->activityService->log($user, ActivityType::POST_CREATED, $post, null, [
                'post_id' => $post->id,
            ]);

            $this->writeMongoPostDocuments($user, $post);

            return $post;
        } finally {
            $lock->release();
        }
    }

    /**
     * Best-effort MongoDB audit trail. Runs after MySQL commit; failures must not affect the post.
     */
    private function writeMongoPostDocuments(User $user, Post $post): void
    {
        try {
            $primaryMedia = $post->mediaAssets->firstWhere('variant', MediaAsset::VARIANT_ORIGINAL)
                ?? $post->mediaAssets->first();

            PostSnapshot::query()->create([
                'post_id' => $post->id,
                'user_id' => $user->id,
                'caption' => $post->caption,
                'metadata' => [
                    'posted_on' => $post->posted_on->toDateString(),
                    'published_at' => $post->published_at?->toIso8601String(),
                    'primary_media_disk' => $primaryMedia?->disk,
                    'primary_media_path' => $primaryMedia?->path,
                    'primary_mime_type' => $primaryMedia?->mime_type,
                ],
            ]);

            ActivityLog::query()->create([
                'action' => 'post_created',
                'actor_user_id' => $user->id,
                'target_type' => 'post',
                'target_id' => $post->id,
            ]);
        } catch (\Throwable) {
            // Mongo optional — post already persisted in MySQL.
        }
    }
}
