<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Auth\Actions\IssueTokenPairAction;
use App\Domains\Auth\Actions\LoginUserAction;
use App\Domains\Auth\Actions\LogoutUserAction;
use App\Domains\Auth\Actions\RefreshSessionAction;
use App\Domains\Auth\Actions\RegisterUserAction;
use App\Domains\Auth\Requests\LoginRequest;
use App\Domains\Auth\Requests\RegisterRequest;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Support\AuthCookieResponder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;

class AuthController extends Controller
{
    private function isBff(Request $request): bool
    {
        $secret = (string) config('auth_cookies.bff_secret');

        return $secret !== '' && hash_equals($secret, (string) $request->header('X-Synthblog-Bff', ''));
    }

    /**
     * @param  array{plain_access: string, plain_refresh: string}  $pair
     */
    private function loginResponse(Request $request, UserResource $user, array $pair): JsonResponse
    {
        $payload = ['data' => ['user' => $user]];

        if ($this->isBff($request)) {
            $payload['data']['access_token'] = $pair['plain_access'];
            $payload['data']['refresh_token'] = $pair['plain_refresh'];

            return response()->json($payload);
        }

        $json = response()->json($payload);

        return AuthCookieResponder::attach($json, $pair['plain_access'], $pair['plain_refresh']);
    }

    public function register(
        RegisterRequest $request,
        RegisterUserAction $register,
        IssueTokenPairAction $issue,
    ): JsonResponse {
        $result = $register->execute($request->validated());
        $pair = $issue->execute($result['user']);

        return $this->loginResponse(
            $request,
            new UserResource($result['user']->load(['profile'])),
            $pair,
        )->setStatusCode(201);
    }

    public function login(
        LoginRequest $request,
        LoginUserAction $login,
        IssueTokenPairAction $issue,
    ): JsonResponse {
        $result = $login->execute(
            $request->validated('email'),
            $request->validated('password'),
        );
        $pair = $issue->execute($result['user']);

        return $this->loginResponse($request, new UserResource($result['user']->load(['profile'])), $pair);
    }

    public function refresh(Request $request, RefreshSessionAction $action): JsonResponse
    {
        $refreshName = (string) config('auth_cookies.refresh_name');
        $plain = $request->cookie($refreshName);
        if (! is_string($plain) || $plain === '') {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }

        try {
            $out = $action->execute($plain);
        } catch (HttpException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
        }

        if ($this->isBff($request)) {
            return response()->json([
                'message' => 'Token refreshed.',
                'data' => [
                    'access_token' => $out['plain_access'],
                    'refresh_token' => $out['plain_refresh'],
                ],
            ]);
        }

        $json = response()->json(['message' => 'Token refreshed.']);

        return AuthCookieResponder::attach($json, $out['plain_access'], $out['plain_refresh']);
    }

    public function logout(Request $request, LogoutUserAction $action): JsonResponse
    {
        $refreshName = (string) config('auth_cookies.refresh_name');
        $plainRefresh = $request->cookie($refreshName);

        $action->execute($request->user(), is_string($plainRefresh) ? $plainRefresh : null);

        $json = response()->json(['message' => 'Logged out successfully.']);

        return AuthCookieResponder::forget($json);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user()->load(['profile.user.userSetting']));
    }
}
