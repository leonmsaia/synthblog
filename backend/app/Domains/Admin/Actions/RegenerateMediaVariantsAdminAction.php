<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use Illuminate\Support\Facades\Artisan;

class RegenerateMediaVariantsAdminAction
{
    public function execute(): int
    {
        return Artisan::call('media:generate-variants');
    }
}
