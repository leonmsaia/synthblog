<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\Favorite;
use App\Models\User;
use App\Support\ActivityType;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ActivityApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_activity_requires_authentication(): void
    {
        $this->getJson('/api/activity')->assertUnauthorized();
    }

    public function test_activity_includes_network_and_targeted_rows(): void
    {
        $viewer = User::factory()->create(['username' => 'viewer']);
        $star = User::factory()->create(['username' => 'star']);

        Favorite::query()->create([
            'user_id' => $viewer->id,
            'favorite_user_id' => $star->id,
        ]);

        Activity::query()->create([
            'actor_user_id' => $star->id,
            'target_user_id' => null,
            'type' => ActivityType::POST_CREATED,
            'subject_type' => 'App\\Models\\Post',
            'subject_id' => 1,
            'metadata' => ['post_id' => 1],
        ]);

        Activity::query()->create([
            'actor_user_id' => $star->id,
            'target_user_id' => $viewer->id,
            'type' => ActivityType::FAVORITED,
            'subject_type' => 'App\\Models\\Favorite',
            'subject_id' => 9,
            'metadata' => ['favorited_username' => $viewer->username],
        ]);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/activity')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_activity_unread_count_requires_authentication(): void
    {
        $this->getJson('/api/activity/unread-count')->assertUnauthorized();
    }

    public function test_activity_mark_seen_requires_authentication(): void
    {
        $this->postJson('/api/activity/mark-seen')->assertUnauthorized();
    }

    public function test_activity_unread_count_and_mark_seen(): void
    {
        $viewer = User::factory()->create(['username' => 'viewer']);
        $star = User::factory()->create(['username' => 'star']);

        Favorite::query()->create([
            'user_id' => $viewer->id,
            'favorite_user_id' => $star->id,
        ]);

        Activity::query()->create([
            'actor_user_id' => $star->id,
            'target_user_id' => null,
            'type' => ActivityType::POST_CREATED,
            'subject_type' => 'App\\Models\\Post',
            'subject_id' => 1,
            'metadata' => ['post_id' => 1],
        ]);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/activity/unread-count')
            ->assertOk()
            ->assertJson(['count' => 1]);

        $this->postJson('/api/activity/mark-seen')->assertNoContent();

        $this->assertNotNull($viewer->fresh()->last_activity_seen_at);

        $this->getJson('/api/activity/unread-count')
            ->assertOk()
            ->assertJson(['count' => 0]);
    }

    public function test_activity_unread_count_respects_last_activity_seen_at(): void
    {
        $seenAt = now()->subHour();
        $viewer = User::factory()->create([
            'username' => 'viewer',
            'last_activity_seen_at' => $seenAt,
        ]);
        $star = User::factory()->create(['username' => 'star']);

        Favorite::query()->create([
            'user_id' => $viewer->id,
            'favorite_user_id' => $star->id,
        ]);

        $old = Activity::query()->create([
            'actor_user_id' => $star->id,
            'target_user_id' => null,
            'type' => ActivityType::POST_CREATED,
            'subject_type' => 'App\\Models\\Post',
            'subject_id' => 10,
            'metadata' => ['post_id' => 10],
        ]);
        Activity::query()->whereKey($old->id)->update([
            'created_at' => $seenAt->copy()->subHour(),
        ]);

        Activity::query()->create([
            'actor_user_id' => $star->id,
            'target_user_id' => null,
            'type' => ActivityType::POST_CREATED,
            'subject_type' => 'App\\Models\\Post',
            'subject_id' => 11,
            'metadata' => ['post_id' => 11],
        ]);

        Sanctum::actingAs($viewer);

        $this->getJson('/api/activity/unread-count')
            ->assertOk()
            ->assertJson(['count' => 1]);
    }
}
