<?php

declare(strict_types=1);

namespace App\Domains\Auth\Requests;

use App\Support\Turnstile\TurnstileVerifier;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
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
        return [
            'username' => ['required', 'string', 'max:64', 'regex:/^[a-zA-Z0-9_]+$/', 'unique:users,username'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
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
