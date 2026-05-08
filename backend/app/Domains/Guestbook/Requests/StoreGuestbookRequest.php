<?php

declare(strict_types=1);

namespace App\Domains\Guestbook\Requests;

use App\Contracts\GuestbookCaptchaContract;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGuestbookRequest extends FormRequest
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
            'body' => ['required', 'string', 'max:10000'],
            'captcha_token' => [
                Rule::requiredIf(fn (): bool => (bool) config('guestbook.captcha_enabled') && ! config('turnstile.enabled')),
                'nullable',
                'string',
                'max:4096',
            ],
            'turnstile_token' => ['nullable', 'string', 'max:4096'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (! config('guestbook.captcha_enabled') && ! config('turnstile.enabled')) {
                return;
            }

            app(GuestbookCaptchaContract::class)->validate($this);
        });
    }
}
