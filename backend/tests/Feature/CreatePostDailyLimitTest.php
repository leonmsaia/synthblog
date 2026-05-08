<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Post;
use App\Models\PostDailyLimit;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class CreatePostDailyLimitTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        config(['posts.media_disk' => 'public']);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    #[Test]
    public function regular_user_can_post_once_per_local_day(): void
    {
        config(['app.timezone' => 'UTC']);
        Carbon::setTestNow(Carbon::parse('2026-05-01 14:00:00', 'UTC'));

        $user = User::factory()->create([
            'timezone' => 'UTC',
            'is_gold' => false,
        ]);

        Sanctum::actingAs($user);
        $created = $this->post('/api/posts', [
            'caption' => 'First',
            'image' => UploadedFile::fake()->image('first.jpg', 80, 60),
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.caption', 'First');

        $url = $created->json('data.image_url');
        $this->assertIsString($url);
        $this->assertStringContainsString('posts/'.$user->id, (string) $url);

        $this->assertSame(1, Post::query()->count());
        $this->assertSame(1, PostDailyLimit::query()->where('user_id', $user->id)->value('posts_count'));

        $this->post('/api/posts', [
            'caption' => 'Second',
            'image' => UploadedFile::fake()->image('second.jpg', 80, 60),
        ], ['Accept' => 'application/json'])
            ->assertStatus(429)
            ->assertJsonPath('code', 'DAILY_POST_LIMIT_EXCEEDED')
            ->assertJsonPath('max_posts_per_day', 1);

        $this->assertSame(1, Post::query()->count());
    }

    #[Test]
    public function gold_user_can_post_up_to_configured_limit(): void
    {
        config(['app.timezone' => 'UTC']);
        config(['posts.daily_post_limits.gold' => 3]);
        Carbon::setTestNow(Carbon::parse('2026-05-02 10:00:00', 'UTC'));

        $user = User::factory()->gold()->create(['timezone' => 'UTC']);

        Sanctum::actingAs($user);
        for ($i = 0; $i < 3; $i++) {
            $this->post('/api/posts', [
                'caption' => "Post {$i}",
                'image' => UploadedFile::fake()->image("p{$i}.jpg", 40, 40),
            ], ['Accept' => 'application/json'])
                ->assertCreated();
        }

        $this->post('/api/posts', [
            'caption' => 'Over limit',
            'image' => UploadedFile::fake()->image('over.jpg', 40, 40),
        ], ['Accept' => 'application/json'])
            ->assertStatus(429)
            ->assertJsonPath('max_posts_per_day', 3);

        $this->assertSame(3, Post::query()->count());
    }

    #[Test]
    public function new_day_resets_limit(): void
    {
        config(['app.timezone' => 'UTC']);
        Carbon::setTestNow(Carbon::parse('2026-05-03 23:00:00', 'UTC'));

        $user = User::factory()->create(['timezone' => 'UTC', 'is_gold' => false]);

        Sanctum::actingAs($user);
        $this->post('/api/posts', [
            'caption' => 'Day 1',
            'image' => UploadedFile::fake()->image('d1.jpg', 50, 50),
        ], ['Accept' => 'application/json'])->assertCreated();

        Carbon::setTestNow(Carbon::parse('2026-05-04 08:00:00', 'UTC'));

        $this->post('/api/posts', [
            'caption' => 'Day 2',
            'image' => UploadedFile::fake()->image('d2.jpg', 50, 50),
        ], ['Accept' => 'application/json'])->assertCreated();

        $this->assertSame(2, Post::query()->count());
    }
}
