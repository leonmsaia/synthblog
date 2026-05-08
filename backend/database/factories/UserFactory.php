<?php

namespace Database\Factories;

use App\Models\Profile;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    public function configure(): static
    {
        return $this->afterCreating(function (User $user): void {
            if (! Profile::query()->where('user_id', $user->id)->exists()) {
                Profile::factory()->create(['user_id' => $user->id]);
            }
        });
    }

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'username' => fake()->unique()->userName(),
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'is_gold' => false,
            'timezone' => null,
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    public function gold(): static
    {
        return $this
            ->state(fn (array $attributes) => [
                'is_gold' => true, // Legacy fallback flag.
            ])
            ->afterCreating(function (User $user): void {
                Subscription::factory()->create([
                    'user_id' => $user->id,
                    'plan_key' => 'gold',
                    'status' => 'active',
                    'current_period_start' => now()->subDay(),
                    'current_period_end' => now()->addMonth(),
                ]);
            });
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }
}
