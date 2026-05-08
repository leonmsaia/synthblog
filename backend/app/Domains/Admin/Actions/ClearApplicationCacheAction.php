<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Support\FeedCache;
use Illuminate\Support\Facades\Artisan;

class ClearApplicationCacheAction
{
    /**
     * @return array{feed_epoch_bumped: bool, artisan_exit_code: int}
     */
    public function execute(): array
    {
        FeedCache::bump();

        $code = Artisan::call('cache:clear');

        return [
            'feed_epoch_bumped' => true,
            'artisan_exit_code' => $code,
        ];
    }
}
