<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\GuestbookEntry;
use App\Models\Profile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GuestbookEntry>
 */
class GuestbookEntryFactory extends Factory
{
    protected $model = GuestbookEntry::class;

    public function definition(): array
    {
        return [
            'profile_id' => Profile::factory(),
            'author_user_id' => User::factory(),
            'body' => fake()->sentence(),
        ];
    }
}
