<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UpdateUserAction
{
    /**
     * @param  array{email?: string, username?: string, name?: string, is_admin?: bool, restore?: bool}  $data
     */
    public function execute(User $actor, User $target, array $data): User
    {
        return DB::transaction(function () use ($actor, $target, $data): User {
            if (! empty($data['restore'])) {
                if (! $target->trashed()) {
                    throw ValidationException::withMessages(['restore' => 'User is not deleted.']);
                }
                $target->restore();
                AdminAudit::log($actor, 'admin_user_restored', 'user', $target->id);

                return $target->fresh();
            }

            if (array_key_exists('email', $data)) {
                $target->email = $data['email'];
            }
            if (array_key_exists('username', $data)) {
                $target->username = $data['username'];
            }
            if (array_key_exists('name', $data)) {
                $target->name = $data['name'];
            }

            if (array_key_exists('is_admin', $data)) {
                $wantAdmin = (bool) $data['is_admin'];
                if (! $wantAdmin && $target->isAdmin()) {
                    $otherAdmins = User::query()
                        ->where('is_admin', true)
                        ->whereKeyNot($target->id)
                        ->count();
                    if ($otherAdmins < 1) {
                        throw ValidationException::withMessages([
                            'is_admin' => 'Cannot remove the last administrator.',
                        ]);
                    }
                }
                $target->is_admin = $wantAdmin;
            }

            $target->save();

            AdminAudit::log($actor, 'admin_user_updated', 'user', $target->id);

            return $target->fresh();
        });
    }
}
