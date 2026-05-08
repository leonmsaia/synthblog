<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Subscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class GoldSubscriptionTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function me_endpoint_uses_active_subscription_for_gold_and_daily_limit(): void
    {
        config(['posts.daily_post_limits.gold' => 6]);

        $user = User::factory()->create(['is_gold' => false]);
        Subscription::factory()->create([
            'user_id' => $user->id,
            'plan_key' => 'gold',
            'status' => 'active',
            'current_period_end' => now()->addDays(15),
        ]);

        Sanctum::actingAs($user);
        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.is_gold', true)
            ->assertJsonPath('data.max_posts_per_day', 6);
    }

    #[Test]
    public function expired_subscription_does_not_grant_gold(): void
    {
        config(['posts.default_max_posts_per_day' => 1]);

        $user = User::factory()->create(['is_gold' => false]);
        Subscription::factory()->create([
            'user_id' => $user->id,
            'plan_key' => 'gold',
            'status' => 'active',
            'current_period_end' => now()->subMinute(),
        ]);

        Sanctum::actingAs($user);
        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.is_gold', false)
            ->assertJsonPath('data.max_posts_per_day', 1);
    }
}
