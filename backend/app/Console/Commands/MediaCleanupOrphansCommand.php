<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\MediaAsset;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class MediaCleanupOrphansCommand extends Command
{
    protected $signature = 'media:cleanup-orphans
                            {--delete-orphans : Delete files on disk that have no matching media_assets row}
                            {--report= : Write a JSON report to this path}
                            {--force : With --delete-orphans, skip confirmation}';

    protected $description = 'Compare posts/* storage files with media_assets (dry-run unless --delete-orphans)';

    public function handle(): int
    {
        $diskName = (string) config('posts.media_disk', config('filesystems.default', 'local'));

        $disk = Storage::disk($diskName);

        if (! $disk->directoryExists('posts') && ! $disk->exists('posts')) {
            $this->warn("Path \"posts\" not found on disk [{$diskName}] — treating as no files.");
            $onDisk = [];
        } else {
            $onDisk = $disk->allFiles('posts');
        }

        $assetRowCount = MediaAsset::query()
            ->withTrashed()
            ->where('disk', $diskName)
            ->count();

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

        $missingFiles = [];
        MediaAsset::query()
            ->withTrashed()
            ->where('disk', $diskName)
            ->orderBy('id')
            ->each(function (MediaAsset $asset) use ($disk, &$missingFiles): void {
                if ($asset->path === null || $asset->path === '') {
                    $missingFiles[] = [
                        'id' => $asset->id,
                        'path' => $asset->path,
                        'post_id' => $asset->post_id,
                        'variant' => $asset->variant,
                        'deleted_at' => $asset->deleted_at?->toIso8601String(),
                        'reason' => 'empty_path',
                    ];

                    return;
                }
                if (! $disk->exists($asset->path)) {
                    $missingFiles[] = [
                        'id' => $asset->id,
                        'path' => $asset->path,
                        'post_id' => $asset->post_id,
                        'variant' => $asset->variant,
                        'deleted_at' => $asset->deleted_at?->toIso8601String(),
                        'reason' => 'file_missing',
                    ];
                }
            });

        $this->info("Disk: {$diskName}");
        $this->line(sprintf('Files under posts/*: %d', count($onDisk)));
        $this->line(sprintf('media_assets rows (this disk, incl. trashed): %d', $assetRowCount));
        $this->newLine();

        $orphanCount = count($orphanFiles);
        $missingCount = count($missingFiles);

        if ($orphanCount === 0) {
            $this->info('No orphan files (every file has a DB reference).');
        } else {
            $this->warn("Orphan files (on disk, no media_assets path): {$orphanCount}");
            $this->table(['path'], array_map(fn (string $p): array => [$p], $orphanFiles));
        }

        $this->newLine();

        if ($missingCount === 0) {
            $this->info('No missing files (every DB path exists on disk).');
        } else {
            $this->warn("DB rows pointing to missing or empty paths: {$missingCount}");
            $this->table(
                ['id', 'path', 'post_id', 'variant', 'reason'],
                array_map(fn (array $r): array => [
                    (string) $r['id'],
                    (string) ($r['path'] ?? ''),
                    (string) ($r['post_id'] ?? ''),
                    (string) ($r['variant'] ?? ''),
                    (string) $r['reason'],
                ], $missingFiles)
            );
        }

        $reportPath = $this->option('report');
        if (is_string($reportPath) && $reportPath !== '') {
            $payload = [
                'disk' => $diskName,
                'generated_at' => now()->toIso8601String(),
                'summary' => [
                    'files_on_disk' => count($onDisk),
                    'orphan_files_count' => $orphanCount,
                    'missing_or_inconsistent_rows_count' => $missingCount,
                ],
                'orphan_files' => $orphanFiles,
                'missing_or_inconsistent' => $missingFiles,
            ];
            if (file_put_contents($reportPath, (string) json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)) === false) {
                $this->error("Could not write report to {$reportPath}");

                return self::FAILURE;
            }
            $this->info("Report written to {$reportPath}");
        }

        $orphanIssue = $orphanCount > 0;
        $deleteFailed = false;

        if ($this->option('delete-orphans')) {
            if ($orphanCount === 0) {
                $this->info('Nothing to delete.');
                $orphanIssue = false;
            } elseif (! $this->option('force') && ! $this->confirm("Delete {$orphanCount} orphan file(s) from disk [{$diskName}]?", false)) {
                $this->warn('Aborted. No files deleted.');
            } else {
                $deleted = 0;
                $failed = 0;
                foreach ($orphanFiles as $path) {
                    if ($disk->delete($path)) {
                        ++$deleted;
                    } else {
                        ++$failed;
                        $this->error("Failed to delete: {$path}");
                    }
                }
                $this->info("Deleted {$deleted} file(s).");
                $deleteFailed = $failed > 0;
                if (! $deleteFailed) {
                    $orphanIssue = false;
                }
            }
        }

        $hasProblems = $missingCount > 0 || $orphanIssue || $deleteFailed;

        return $hasProblems ? self::FAILURE : self::SUCCESS;
    }
}
