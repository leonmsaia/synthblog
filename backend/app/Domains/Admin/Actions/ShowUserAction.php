<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Models\User;

class ShowUserAction
{
    public function execute(int $id): ?User
    {
        return User::query()->withTrashed()->with(['profile', 'userSetting'])->find($id);
    }
}
