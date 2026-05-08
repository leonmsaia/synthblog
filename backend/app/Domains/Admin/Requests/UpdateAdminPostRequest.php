<?php

declare(strict_types=1);

namespace App\Domains\Admin\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateAdminPostRequest extends FormRequest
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
            'caption' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'is_listed' => ['sometimes', 'boolean'],
            'is_commentable' => ['sometimes', 'boolean'],
            'variants_generated' => ['sometimes', 'boolean'],
            'variants_failed' => ['sometimes', 'boolean'],
        ];
    }
}
