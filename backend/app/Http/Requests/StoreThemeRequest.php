<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Domains\Profiles\Services\ProfileThemeResolver;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreThemeRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:160'],
            'is_public' => ['sometimes', 'boolean'],
            'config' => ['required', 'array'],
            'config.background_color' => ['sometimes', ...$hex],
            'config.background_type' => [
                'sometimes',
                'string',
                Rule::in(['color', 'tile', 'repeat-x', 'repeat-y', 'glitter']),
            ],
            'config.background_image_url' => ['sometimes', 'nullable', 'string', 'max:2048', 'regex:/^https?:\/\/.+/i'],
            'config.text_color' => ['sometimes', ...$hex],
            'config.link_color' => ['sometimes', ...$hex],
            'config.panel_color' => ['sometimes', ...$hex],
            'config.border_color' => ['sometimes', ...$hex],
            'config.font_family' => ['sometimes', 'nullable', 'string', Rule::in(ProfileThemeResolver::allowedFonts())],
            'config.tagline' => ['sometimes', 'nullable', 'string', 'max:200'],
            'config.show_recent_photos' => ['sometimes', 'boolean'],
            'config.show_friends' => ['sometimes', 'boolean'],
            'config.show_guestbook_preview' => ['sometimes', 'boolean'],
            'config.enable_blink' => ['sometimes', 'boolean'],
            'config.enable_marquee' => ['sometimes', 'boolean'],
            'config.ascii_art' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ];
    }
}
