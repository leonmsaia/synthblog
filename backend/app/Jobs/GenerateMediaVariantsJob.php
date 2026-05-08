<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Domains\Media\Services\MediaService;
use App\Models\MediaAsset;
use App\Models\Post;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Contracts\Queue\ShouldQueueAfterCommit;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Throwable;

class GenerateMediaVariantsJob implements ShouldBeUnique, ShouldQueue, ShouldQueueAfterCommit
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    /**
     * Seconds the unique lock is held (must exceed worst-case variant generation time).
     */
    public int $uniqueFor = 3600;

    public function __construct(
        public int $originalMediaAssetId,
    ) {}

    public function uniqueId(): string
    {
        return 'media-variants:'.$this->originalMediaAssetId;
    }

    /**
     * @return array<int, int>
     */
    public function backoff(): array
    {
        return [10, 60, 120];
    }

    public function handle(MediaService $mediaService): void
    {
        $original = MediaAsset::query()->find($this->originalMediaAssetId);
        if ($original === null) {
            return;
        }

        $mediaService->backfillVariantsForOriginal($original);
    }

    public function failed(?Throwable $exception): void
    {
        if ($exception !== null) {
            report($exception);
        }

        $original = MediaAsset::query()->find($this->originalMediaAssetId);
        if ($original !== null && $original->post_id !== null) {
            Post::query()->whereKey($original->post_id)->update(['variants_failed' => true]);
        }
    }
}
