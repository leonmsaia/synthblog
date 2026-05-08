<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Favorite;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FavoritesFeedTest extends TestCase
{
    use RefreshDatabase;

    public function test_favorites_feed_requires_authentication(): void
    {
        $this->getJson('/api/feed/favorites')->assertUnauthorized();
    }

    public function test_favorites_feed_is_empty_when_user_has_no_favorites(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/feed/favorites')
            ->assertOk()
            ->assertJsonPath('meta.total', 0)
            ->assertJsonCount(0, 'data');
    }

    public function test_favorites_feed_returns_posts_newest_first(): void
    {
        $viewer = User::factory()->create();
        $author = User::factory()->create();

        Favorite::query()->create([
            'user_id' => $viewer->id,
            'favorite_user_id' => $author->id,
        ]);

        $older = Post::factory()->create([
            'user_id' => $author->id,
            'posted_on' => now()->subDays(2)->toDateString(),
            'published_at' => now()->subDays(2),
            'is_hidden' => false,
        ]);
        Post::query()->whereKey($older->id)->update(['created_at' => now()->subDays(3)]);

        $newer = Post::factory()->create([
            'user_id' => $author->id,
            'posted_on' => now()->toDateString(),
            'published_at' => now(),
            'is_hidden' => false,
        ]);
        Post::query()->whereKey($newer->id)->update(['created_at' => now()->subSecond()]);

        Post::factory()->create([
            'user_id' => $author->id,
            'posted_on' => now()->toDateString(),
            'is_hidden' => true,
        ]);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/feed/favorites?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.id', $newer->id)
            ->assertJsonPath('data.1.id', $older->id);
    }
}
