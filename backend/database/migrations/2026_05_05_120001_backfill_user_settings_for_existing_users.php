<?php

use App\Models\User;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        foreach (User::query()->whereDoesntHave('userSetting')->cursor() as $user) {
            $user->userSetting()->create([
                'profile_layout' => 'classic',
            ]);
        }
    }

    public function down(): void
    {
        // No-op: no safe automatic rollback for per-user rows.
    }
};
