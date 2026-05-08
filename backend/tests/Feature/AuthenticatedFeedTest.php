<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Comment;
use App\Models\Favorite;
use App\Models\Follow;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AuthenticatedFeedTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function feed_includes_followed_and_own_posts_ordered_by_published_at_with_counts_and_favorite_flag(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $carol = User::factory()->create();

        Follow::query()->create([
            'follower_id' => $alice->id,
            'following_id' => $bob->id,
        ]);
        Favorite::query()->create([
            'user_id' => $alice->id,
            'favorite_user_id' => $bob->id,
        ]);

        $bobOld = Post::factory()->for($bob)->create([
            'posted_on' => '2026-01-01',
            'published_at' => '2026-01-01 09:00:00',
        ]);
        $bobNew = Post::factory()->for($bob)->create([
            'posted_on' => '2026-01-02',
            'published_at' => '2026-01-02 12:00:00',
        ]);
        $alicePost = Post::factory()->for($alice)->create([
            'posted_on' => '2026-01-02',
            'published_at' => '2026-01-02 11:00:00',
        ]);

        Post::factory()->for($carol)->create([
            'posted_on' => '2026-01-03',
            'published_at' => '2026-01-03 15:00:00',
        ]);

        Comment::factory()->create([
            'post_id' => $bobNew->id,
            'user_id' => $alice->id,
            'body' => 'Nice',
        ]);

        Sanctum::actingAs($alice);
        $response = $this->getJson('/api/feed?per_page=10');

        $response->assertOk();
        $this->assertCount(3, $response->json('data'));

        $ids = collect($response->json('data'))->pluck('id')->all();
        $this->assertSame([$bobNew->id, $alicePost->id, $bobOld->id], $ids);

        $rowBobNew = collect($response->json('data'))->firstWhere('id', $bobNew->id);
        $this->assertSame(1, $rowBobNew['comments_count']);
        $this->assertTrue($rowBobNew['is_favorite']);

        $rowAlice = collect($response->json('data'))->firstWhere('id', $alicePost->id);
        $this->assertSame(0, $rowAlice['comments_count']);
        $this->assertFalse($rowAlice['is_favorite']);
    }
}
