<?php

declare(strict_types=1);

namespace App\Domains\Posts\Actions;

use App\Domains\Media\Services\MediaService;
use App\Models\Post;

class DeletePostAction
{
    public function __construct(
        private readonly MediaService $mediaService,
    ) {}

    public function execute(Post $post): void
    {
        $post->loadMissing('mediaAssets');
        $this->mediaService->deleteAssetsForPost($post);
        $post->delete();
    }
}
