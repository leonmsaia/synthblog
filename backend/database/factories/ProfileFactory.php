<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Profile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Profile>
 */
class ProfileFactory extends Factory
{
    protected $model = Profile::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'bio' => fake()->optional()->sentence(),
            'location' => fake()->optional()->city(),
            'website' => fake()->optional()->url(),
            'status_message' => fake()->optional()->sentence(6),
            'is_public' => true,
        ];
    }
}
