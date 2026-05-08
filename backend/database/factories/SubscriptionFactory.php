<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Subscription;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Subscription>
 */
class SubscriptionFactory extends Factory
{
    protected $model = Subscription::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'plan_key' => 'gold',
            'status' => 'active',
            'payment_provider' => 'stripe',
            'provider_subscription_id' => fake()->unique()->bothify('sub_########'),
            'current_period_start' => now()->subDay(),
            'current_period_end' => now()->addMonth(),
        ];
    }
}
