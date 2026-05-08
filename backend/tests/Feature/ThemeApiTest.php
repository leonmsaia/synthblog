<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ThemeApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_list_public_themes(): void
    {
        $author = User::factory()->create();
        Theme::query()->create([
            'user_id' => $author->id,
            'name' => 'Retro gray',
            'config' => [
                'background_color' => '#E8E8E8',
                'text_color' => '#000000',
                'link_color' => '#0000EE',
                'panel_color' => '#F0F0F0',
                'border_color' => '#999999',
                'font_family' => 'Verdana',
                'tagline' => 'Hi',
                'banner_media_asset_id' => null,
                'show_recent_photos' => true,
                'show_friends' => true,
                'show_guestbook_preview' => true,
            ],
            'is_public' => true,
        ]);

        Theme::query()->create([
            'user_id' => $author->id,
            'name' => 'Private',
            'config' => ['background_color' => '#000000'],
            'is_public' => false,
        ]);

        $this->getJson('/api/themes')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_authenticated_user_can_create_and_apply_theme(): void
    {
        $author = User::factory()->create();
        $applier = User::factory()->create();
        $applier->profile()->create(['is_public' => true, 'bio' => null]);

        $theme = Theme::query()->create([
            'user_id' => $author->id,
            'name' => 'Purple',
            'config' => [
                'background_color' => '#1a0a2e',
                'text_color' => '#E8E0FF',
                'link_color' => '#CC99FF',
                'panel_color' => '#2d1b4e',
                'border_color' => '#8866CC',
                'font_family' => 'Tahoma',
                'tagline' => 'Shared',
                'banner_media_asset_id' => null,
                'show_recent_photos' => true,
                'show_friends' => true,
                'show_guestbook_preview' => true,
            ],
            'is_public' => true,
        ]);

        Sanctum::actingAs($applier);

        $this->postJson("/api/themes/{$theme->id}/apply")
            ->assertOk();

        $applier->profile()->refresh();
        $this->assertIsArray($applier->profile->theme_config);
        $this->assertSame('#1a0a2e', $applier->profile->theme_config['background_color']);
        $this->assertNull($applier->profile->theme_config['banner_media_asset_id'] ?? null);
    }

    public function test_store_theme_strips_banner_media_id(): void
    {
        $user = User::factory()->create();

        Sanctum::actingAs($user);

        $this->postJson('/api/themes', [
            'name' => 'My pack',
            'is_public' => true,
            'config' => [
                'background_color' => '#E8E8E8',
                'text_color' => '#000000',
                'link_color' => '#0000EE',
                'panel_color' => '#F0F0F0',
                'border_color' => '#999999',
                'font_family' => 'Verdana',
                'tagline' => '',
                'banner_media_asset_id' => 999,
                'show_recent_photos' => true,
                'show_friends' => true,
                'show_guestbook_preview' => true,
            ],
        ])
            ->assertOk();

        $row = Theme::query()->first();
        $this->assertNotNull($row);
        $this->assertNull($row->config['banner_media_asset_id'] ?? null);
    }
}
