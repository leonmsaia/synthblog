<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Post>
 */
class PostFactory extends Factory
{
    protected $model = Post::class;

    public function definition(): array
    {
        $day = fake()->date();

        return [
            'user_id' => User::factory(),
            'posted_on' => $day,
            'caption' => fake()->sentence(),
            'published_at' => $day.' 12:00:00',
        ];
    }
}
