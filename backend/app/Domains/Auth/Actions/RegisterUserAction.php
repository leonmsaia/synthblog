<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class RegisterUserAction
{
    /**
     * @param  array{username: string, name: string, email: string, password: string}  $data
     * @return array{user: User}
     */
    public function execute(array $data): array
    {
        return DB::transaction(function () use ($data) {
            $user = User::query()->create([
                'username' => $data['username'],
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
            ]);

            $user->profile()->create([
                'bio' => null,
                'website' => null,
                'is_public' => true,
            ]);

            $user->userSetting()->create([
                'profile_layout' => 'classic',
            ]);

            return [
                'user' => $user->fresh(['profile', 'userSetting']),
            ];
        });
    }
}
