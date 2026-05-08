<?php

declare(strict_types=1);

namespace App\Domains\Comments\Requests;

use App\Support\Turnstile\TurnstileVerifier;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCommentRequest extends FormRequest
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
        return [
            'body' => ['required', 'string', 'max:5000'],
            'turnstile_token' => [
                Rule::requiredIf(fn (): bool => (bool) config('turnstile.enabled')),
                'nullable',
                'string',
                'max:4096',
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
