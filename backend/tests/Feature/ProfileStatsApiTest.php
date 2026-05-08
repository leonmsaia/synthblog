<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Favorite;
use App\Models\GuestbookEntry;
use App\Models\Post;
use App\Models\Profile;
use App\Models\ProfileVisit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfileStatsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_profile_includes_stats(): void
    {
        $owner = User::factory()->create(['username' => 'photologowner']);
        $profile = Profile::factory()->create(['user_id' => $owner->id]);

        Post::factory()->count(2)->create([
            'user_id' => $owner->id,
            'posted_on' => now()->toDateString(),
            'is_hidden' => false,
        ]);
        Post::factory()->create([
            'user_id' => $owner->id,
            'posted_on' => now()->subDay()->toDateString(),
            'is_hidden' => true,
        ]);

        $fan = User::factory()->create();
        GuestbookEntry::factory()->create([
            'profile_id' => $profile->id,
            'author_user_id' => $fan->id,
            'body' => 'Hi',
            'is_hidden' => false,
        ]);
        GuestbookEntry::factory()->create([
            'profile_id' => $profile->id,
            'author_user_id' => $fan->id,
            'body' => 'Hidden',
            'is_hidden' => true,
        ]);

        Favorite::query()->create([
            'user_id' => $fan->id,
            'favorite_user_id' => $owner->id,
        ]);

        ProfileVisit::query()->create([
            'profile_user_id' => $owner->id,
            'visitor_user_id' => null,
            'ip_hash' => str_repeat('a', 64),
        ]);

        $response = $this->getJson("/api/profiles/{$owner->username}");

        $response->assertOk();
        $response->assertJsonPath('data.stats.posts', 2);
        $response->assertJsonPath('data.stats.guestbook', 1);
        $response->assertJsonPath('data.stats.favorites', 1);
        $response->assertJsonPath('data.stats.visits', 2);
        $response->assertJsonPath('data.favorites_count', 0);
    }
}
