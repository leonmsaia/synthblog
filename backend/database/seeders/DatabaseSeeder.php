<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $demoSeed = $this->app->environment('local', 'staging')
            || filter_var(env('ALPHA_DEMO_SEED', false), FILTER_VALIDATE_BOOLEAN);

        if ($demoSeed) {
            $this->call(DemoSocialSeeder::class);

            return;
        }

        User::factory()->create([
            'username' => 'testuser',
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);
    }
}
