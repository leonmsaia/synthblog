<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Domains\Media\Services\MediaService;
use App\Models\MediaAsset;
use Illuminate\Console\Command;

class GenerateMediaVariantsCommand extends Command
{
    protected $signature = 'media:generate-variants';

    protected $description = 'Backfill missing thumb and medium files and MediaAsset rows from originals';

    public function handle(): int
    {
        $service = MediaService::fromConfig();

        $query = MediaAsset::query()
            ->whereNotNull('post_id')
            ->where(function ($q): void {
                $q->where('variant', MediaAsset::VARIANT_ORIGINAL)
                    ->orWhereNull('variant')
                    ->orWhere('variant', '');
            })
            ->orderBy('id');

        $total = (clone $query)->count();
        if ($total === 0) {
            $this->info('No original media assets to process.');

            return self::SUCCESS;
        }

        $this->info("Processing {$total} original asset(s)…");

        $bar = $this->output->createProgressBar($total);
        $bar->start();

        $written = 0;
        $skipped = 0;
        $failed = 0;

        foreach ($query->cursor() as $original) {
            /** @var MediaAsset $original */
            try {
                if ($service->backfillVariantsForOriginal($original)) {
                    ++$written;
                } else {
                    ++$skipped;
                }
            } catch (\Throwable $e) {
                ++$failed;
                $this->newLine();
                $this->error(sprintf(
                    '[media_asset_id=%d, post_id=%s] %s',
                    $original->id,
                    (string) $original->post_id,
                    $e->getMessage()
                ));
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);
        $this->info(sprintf(
            'Done. Variants written: %d; skipped (already had thumb+medium): %d; failed: %d',
            $written,
            $skipped,
            $failed
        ));

        return $failed > 0 ? self::FAILURE : self::SUCCESS;
    }
}
