<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\MediaAsset;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

/**
 * Deletes files on disk that are not referenced by any media_assets row (same logic as media:cleanup-orphans).
 */
class CleanupOrphanMediaFilesAction
{
    /**
     * @return array{disk: string, deleted: int, failed: int, orphan_files: int}
     */
    public function execute(User $actor): array
    {
        $diskName = (string) config('posts.media_disk', config('filesystems.default', 'local'));
        $disk = Storage::disk($diskName);

        if (! $disk->directoryExists('posts') && ! $disk->exists('posts')) {
            AdminAudit::log($actor, 'admin_media_orphans_cleanup', 'system', null);

            return [
                'disk' => $diskName,
                'deleted' => 0,
                'failed' => 0,
                'orphan_files' => 0,
            ];
        }

        $onDisk = $disk->allFiles('posts');

        $pathsReferenced = MediaAsset::query()
            ->withTrashed()
            ->where('disk', $diskName)
            ->whereNotNull('path')
            ->where('path', '!=', '')
            ->pluck('path')
            ->unique()
            ->values()
            ->all();

        $referencedSet = array_fill_keys($pathsReferenced, true);

        $orphanFiles = [];
        foreach ($onDisk as $relativePath) {
            if (! isset($referencedSet[$relativePath])) {
                $orphanFiles[] = $relativePath;
            }
        }

        $deleted = 0;
        $failed = 0;

        foreach ($orphanFiles as $path) {
            if ($disk->delete($path)) {
                ++$deleted;
            } else {
                ++$failed;
            }
        }

        AdminAudit::log($actor, 'admin_media_orphans_cleanup', 'system', null);

        return [
            'disk' => $diskName,
            'deleted' => $deleted,
            'failed' => $failed,
            'orphan_files' => count($orphanFiles),
        ];
    }
}
