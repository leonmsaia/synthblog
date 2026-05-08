<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\MediaAsset;
use App\Models\Post;
use App\Models\User;
use App\Support\FeedCache;
use Illuminate\Support\Facades\Storage;

class ForceDeletePostAdminAction
{
    public function execute(User $actor, Post $post): void
    {
        $id = $post->id;

        $assets = MediaAsset::query()
            ->withTrashed()
            ->where('post_id', $id)
            ->get();

        foreach ($assets as $asset) {
            if ($asset->path !== null && $asset->path !== '') {
                try {
                    Storage::disk($asset->disk)->delete($asset->path);
                } catch (\Throwable) {
                    // best effort
                }
            }
            $asset->forceDelete();
        }

        $post->forceDelete();
        FeedCache::bump();
        AdminAudit::log($actor, 'admin_post_force_deleted', 'post', $id);
    }
}
