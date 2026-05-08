<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateUserSettingsRequest;
use App\Http\Resources\UserSettingResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserSettingsController extends Controller
{
    /**
     * @return array<string, null>
     */
    private function defaultAttributes(): array
    {
        return [
            'theme_color' => null,
            'background_color' => null,
            'font_family' => null,
            'font_size' => null,
            'profile_layout' => 'classic',
            'bio' => null,
            'avatar_url' => null,
            'banner_url' => null,
        ];
    }

    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $row = $user->userSetting()->firstOrCreate(
            ['user_id' => $user->id],
            $this->defaultAttributes(),
        );

        $user->loadMissing('profile');
        $payload = (new UserSettingResource($row))->toArray($request);
        if (($payload['bio'] ?? null) === null && $user->profile?->bio !== null) {
            $payload['bio'] = $user->profile->bio;
        }

        return response()->json(['data' => $payload]);
    }

    public function update(UpdateUserSettingsRequest $request): JsonResponse
    {
        $user = $request->user();
        $row = $user->userSetting()->firstOrCreate(
            ['user_id' => $user->id],
            $this->defaultAttributes(),
        );

        $validated = $request->validated();
        $row->fill($validated);
        $row->save();

        if (array_key_exists('bio', $validated)) {
            $profile = $user->profile()->firstOrCreate(
                ['user_id' => $user->id],
                ['is_public' => true],
            );
            $profile->bio = $validated['bio'];
            $profile->save();
        }

        return response()->json(['data' => new UserSettingResource($row->fresh())]);
    }
}
