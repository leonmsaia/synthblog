<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ModerationReasonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'reason' => ['nullable', 'string', 'max:500'],
        ];
    }
}
