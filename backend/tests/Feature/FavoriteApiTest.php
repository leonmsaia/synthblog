<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Favorite;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class FavoriteApiTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function guest_can_list_profile_favorites(): void
    {
        $owner = User::factory()->create();
        $star = User::factory()->create();
        Favorite::query()->create([
            'user_id' => $owner->id,
            'favorite_user_id' => $star->id,
        ]);

        $this->getJson("/api/profiles/{$owner->username}/favorites")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.username', $star->username)
            ->assertJsonStructure(['data' => [['id', 'username', 'avatar_url', 'photolog_url']]]);
    }

    #[Test]
    public function user_can_add_and_remove_favorite_by_username(): void
    {
        $actor = User::factory()->create();
        $target = User::factory()->create();

        Sanctum::actingAs($actor);

        $this->postJson("/api/favorites/{$target->username}")
            ->assertNoContent();

        $this->assertDatabaseHas('favorites', [
            'user_id' => $actor->id,
            'favorite_user_id' => $target->id,
        ]);

        $this->postJson("/api/favorites/{$target->username}")
            ->assertNoContent();

        $this->assertEquals(1, Favorite::query()->where('user_id', $actor->id)->count());

        $this->deleteJson("/api/favorites/{$target->username}")
            ->assertNoContent();

        $this->assertDatabaseMissing('favorites', [
            'user_id' => $actor->id,
            'favorite_user_id' => $target->id,
        ]);
    }

    #[Test]
    public function cannot_favorite_self(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson("/api/favorites/{$user->username}")
            ->assertUnprocessable();
    }
}
