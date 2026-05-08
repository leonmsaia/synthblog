<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\GuestbookEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class GuestbookTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function profile_owner_can_delete_guestbook_entry(): void
    {
        $owner = User::factory()->create();
        $signer = User::factory()->create();

        $profile = $owner->profile()->firstOrFail();
        $entry = GuestbookEntry::factory()->create([
            'profile_id' => $profile->id,
            'author_user_id' => $signer->id,
            'body' => 'Hola',
        ]);

        Sanctum::actingAs($owner);
        $this->deleteJson("/api/profiles/{$owner->username}/guestbook/{$entry->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Eliminado.');

        $this->assertSoftDeleted('guestbook_entries', ['id' => $entry->id]);
    }

    #[Test]
    public function non_owner_cannot_delete_guestbook_entry(): void
    {
        $owner = User::factory()->create();
        $signer = User::factory()->create();
        $other = User::factory()->create();

        $profile = $owner->profile()->firstOrFail();
        $entry = GuestbookEntry::factory()->create([
            'profile_id' => $profile->id,
            'author_user_id' => $signer->id,
        ]);

        Sanctum::actingAs($other);
        $this->deleteJson("/api/profiles/{$owner->username}/guestbook/{$entry->id}")
            ->assertForbidden();
    }

    #[Test]
    public function guestbook_signing_is_rate_limited_per_user(): void
    {
        config(['guestbook.rate_limit_attempts' => 2]);
        config(['guestbook.rate_limit_decay_seconds' => 600]);

        $owner = User::factory()->create();
        $signer = User::factory()->create();

        Sanctum::actingAs($signer);

        $this->postJson("/api/profiles/{$owner->username}/guestbook", [
            'body' => 'Primera firma',
        ])->assertCreated();

        $this->postJson("/api/profiles/{$owner->username}/guestbook", [
            'body' => 'Segunda firma',
        ])->assertCreated();

        $this->postJson("/api/profiles/{$owner->username}/guestbook", [
            'body' => 'Tercera firma',
        ])->assertUnprocessable();

        RateLimiter::clear('guestbook:sign:'.$signer->id);

        $this->postJson("/api/profiles/{$owner->username}/guestbook", [
            'body' => 'Tras limpiar límite',
        ])->assertCreated();
    }

    #[Test]
    public function guestbook_alias_route_post_matches_profiles_route(): void
    {
        $owner = User::factory()->create();
        $signer = User::factory()->create();

        Sanctum::actingAs($signer);

        $this->postJson("/api/guestbook/{$owner->username}", [
            'body' => 'Firma vía /api/guestbook/{username}',
        ])
            ->assertCreated()
            ->assertJsonStructure(['data' => ['id', 'body', 'created_at', 'author', 'can_delete']]);

        $this->assertDatabaseHas('guestbook_entries', [
            'author_user_id' => $signer->id,
            'body' => 'Firma vía /api/guestbook/{username}',
        ]);
    }

    #[Test]
    public function guestbook_alias_route_delete_matches_profiles_route(): void
    {
        $owner = User::factory()->create();
        $signer = User::factory()->create();

        $profile = $owner->profile()->firstOrFail();
        $entry = GuestbookEntry::factory()->create([
            'profile_id' => $profile->id,
            'author_user_id' => $signer->id,
            'body' => 'Borrar vía alias',
        ]);

        Sanctum::actingAs($owner);
        $this->deleteJson("/api/guestbook/{$owner->username}/{$entry->id}")
            ->assertOk()
            ->assertJsonPath('message', 'Eliminado.');

        $this->assertSoftDeleted('guestbook_entries', ['id' => $entry->id]);
    }
}
