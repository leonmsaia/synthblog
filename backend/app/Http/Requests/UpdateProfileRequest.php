<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domains\Profiles\Services\ProfileThemeResolver;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $hex = ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'];

        return [
            'bio' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'location' => ['sometimes', 'nullable', 'string', 'max:128'],
            'website' => ['sometimes', 'nullable', 'string', 'max:512', 'regex:/^https?:\/\/.+/i'],
            'status_message' => ['sometimes', 'nullable', 'string', 'max:255'],
            'language' => ['sometimes', 'string', Rule::in(['en', 'es'])],
            'theme_config' => ['sometimes', 'array'],
            'theme_config.background_color' => ['sometimes', ...$hex],
            'theme_config.background_type' => [
                'sometimes',
                'string',
                Rule::in(['color', 'tile', 'repeat-x', 'repeat-y', 'glitter']),
            ],
            'theme_config.background_image_url' => ['sometimes', 'nullable', 'string', 'max:2048', 'regex:/^https?:\/\/.+/i'],
            'theme_config.text_color' => ['sometimes', ...$hex],
            'theme_config.link_color' => ['sometimes', ...$hex],
            'theme_config.panel_color' => ['sometimes', ...$hex],
            'theme_config.border_color' => ['sometimes', ...$hex],
            'theme_config.font_family' => ['sometimes', 'nullable', 'string', Rule::in(ProfileThemeResolver::allowedFonts())],
            'theme_config.tagline' => ['sometimes', 'nullable', 'string', 'max:200'],
            'theme_config.banner_media_asset_id' => [
                'sometimes', 'nullable', 'integer', 'min:1',
                Rule::exists('media_assets', 'id')->where(
                    fn ($q) => $q->where('user_id', $this->user()->id)->whereNull('post_id'),
                ),
            ],
            'theme_config.show_recent_photos' => ['sometimes', 'boolean'],
            'theme_config.show_friends' => ['sometimes', 'boolean'],
            'theme_config.show_guestbook_preview' => ['sometimes', 'boolean'],
            'theme_config.enable_blink' => ['sometimes', 'boolean'],
            'theme_config.enable_marquee' => ['sometimes', 'boolean'],
            'theme_config.ascii_art' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'theme_config.onboarding_dismissed' => ['sometimes', 'boolean'],
            'theme_config.mood_key' => ['sometimes', 'nullable', 'string', Rule::in(ProfileThemeResolver::allowedMoodKeys())],
            'theme_config.top_friend_user_ids' => ['sometimes', 'array', 'max:8'],
            'theme_config.top_friend_user_ids.*' => [
                'integer',
                'min:1',
                Rule::exists('favorites', 'favorite_user_id')->where('user_id', $this->user()->id),
            ],
            'theme_config.profile_stamps' => ['sometimes', 'array', 'max:10'],
            'theme_config.profile_stamps.*' => ['string', 'max:2048', 'regex:/^https:\/\/.+/i'],
            'theme_config.divider_style' => ['sometimes', 'string', Rule::in(ProfileThemeResolver::allowedDividerStyles())],
            'theme_config.cursor_sparkles' => ['sometimes', 'boolean'],
            'theme_config.show_top_friends' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $merges = [];
        foreach (['bio', 'location', 'status_message'] as $key) {
            if (! $this->has($key)) {
                continue;
            }
            $v = $this->input($key);
            $merges[$key] = is_string($v) ? strip_tags($v) : $v;
        }
        if ($merges !== []) {
            $this->merge($merges);
        }
    }
}
