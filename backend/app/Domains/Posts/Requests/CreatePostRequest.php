<?php

declare(strict_types=1);

namespace App\Domains\Posts\Requests;

use App\Support\Turnstile\TurnstileVerifier;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreatePostRequest extends FormRequest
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
        $maxKb = (int) config('posts.post_image_max_kb', 5120);

        return [
            'caption' => ['nullable', 'string', 'max:2000'],
            'photolog_extras' => ['sometimes', 'nullable', 'array'],
            'photolog_extras.title' => ['sometimes', 'nullable', 'string', 'max:120'],
            'photolog_extras.listening_to' => ['sometimes', 'nullable', 'string', 'max:120'],
            'photolog_extras.camera' => ['sometimes', 'nullable', 'string', 'max:120'],
            'photolog_extras.mood' => ['sometimes', 'nullable', 'string', 'max:64'],
            'photolog_extras.location' => ['sometimes', 'nullable', 'string', 'max:128'],
            'photolog_extras.dedicated_to' => ['sometimes', 'nullable', 'string', 'max:120'],
            'published_at' => ['nullable', 'date'],
            'turnstile_token' => [
                Rule::requiredIf(fn (): bool => (bool) config('turnstile.enabled')),
                'nullable',
                'string',
                'max:4096',
            ],
            'image' => [
                'required',
                'file',
                'image',
                'mimes:jpeg,jpg,png,gif,webp',
                'max:'.$maxKb,
            ],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            app(TurnstileVerifier::class)->assertValid(
                $this->input('turnstile_token'),
                $this->ip(),
            );
        });
    }
}
