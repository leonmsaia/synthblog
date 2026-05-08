<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class DeleteUserAction
{
    public function execute(User $actor, User $target): void
    {
        if ($actor->is($target)) {
            throw ValidationException::withMessages(['user' => 'Cannot delete your own account.']);
        }

        if ($target->isAdmin()) {
            $otherAdmins = User::query()
                ->where('is_admin', true)
                ->whereKeyNot($target->id)
                ->count();
            if ($otherAdmins < 1) {
                throw ValidationException::withMessages(['user' => 'Cannot delete the last administrator.']);
            }
        }

        $target->delete();

        AdminAudit::log($actor, 'admin_user_deleted', 'user', $target->id);
    }
}
