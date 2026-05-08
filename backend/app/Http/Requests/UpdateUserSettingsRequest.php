<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $hex = ['nullable', 'string', 'max:32', 'regex:/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/'];

        return [
            'theme_color' => $hex,
            'background_color' => $hex,
            'font_family' => ['nullable', 'string', 'max:128'],
            'font_size' => ['nullable', 'string', 'max:16', Rule::in(['xs', 'sm', 'md', 'lg', 'inherit'])],
            'profile_layout' => ['nullable', 'string', 'max:32', Rule::in(['classic', 'compact', 'wide'])],
            'bio' => ['nullable', 'string', 'max:5000'],
            'avatar_url' => ['nullable', 'string', 'max:2048'],
            'banner_url' => ['nullable', 'string', 'max:2048'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'theme_color.regex' => 'El color de tema debe ser un hexadecimal (#RGB o #RRGGBB).',
            'background_color.regex' => 'El color de fondo debe ser un hexadecimal (#RGB o #RRGGBB).',
        ];
    }
}
