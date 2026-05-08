<?php

declare(strict_types=1);

namespace App\Domains\Admin\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAdminUserRequest extends FormRequest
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
        /** @var User $target */
        $target = $this->route('targetUser');

        return [
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($target->id)],
            'username' => ['sometimes', 'string', 'max:255', Rule::unique('users', 'username')->ignore($target->id)],
            'name' => ['sometimes', 'string', 'max:255'],
            'is_admin' => ['sometimes', 'boolean'],
            'restore' => ['sometimes', 'boolean'],
        ];
    }
}
