<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\MediaAsset;
use App\Models\User;
use App\Support\FeedCache;
use Illuminate\Support\Facades\Storage;

class DeleteMediaAssetAdminAction
{
    public function execute(User $actor, MediaAsset $asset): void
    {
        $id = $asset->id;

        if ($asset->path !== null && $asset->path !== '') {
            try {
                Storage::disk($asset->disk)->delete($asset->path);
            } catch (\Throwable) {
                // best effort
            }
        }

        $asset->forceDelete();
        FeedCache::bump();
        AdminAudit::log($actor, 'admin_media_deleted', 'media_asset', $id);
    }
}
