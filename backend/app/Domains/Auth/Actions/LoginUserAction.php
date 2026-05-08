<?php

declare(strict_types=1);

namespace App\Domains\Auth\Actions;

use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class LoginUserAction
{
    /**
     * @return array{user: User}
     */
    public function execute(string $email, string $password): array
    {
        $user = User::query()->where('email', $email)->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if ($user->isBannedEffective()) {
            throw new HttpResponseException(
                response()->json(['message' => 'Your account is banned.'], 403),
            );
        }

        return [
            'user' => $user->load('profile'),
        ];
    }
}
