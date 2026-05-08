<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class BanUserRequest extends FormRequest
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
            'banned_until' => ['nullable', 'date', 'after:now'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            /** @var User|null $target */
            $target = $this->route('targetUser');
            $actor = $this->user();
            if ($target !== null && $actor instanceof User && $target->id === $actor->id) {
                $validator->errors()->add('target', 'You cannot ban your own account.');
            }
        });
    }
}
