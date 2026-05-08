<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Media\Services\MediaService;
use App\Domains\Profiles\Actions\GetPublicProfileByUsernameAction;
use App\Domains\Profiles\Actions\SearchPublicPhotologsByUsernameAction;
use App\Domains\Profiles\Services\ProfileThemeResolver;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProfileBannerRequest;
use App\Http\Requests\StoreProfileThemeBackgroundRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Domains\Profiles\Services\ProfileVisitRecorder;
use App\Http\Resources\PublicProfileResource;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    /**
     * Retro directory search: public photologs whose username contains the query.
     *
     * @return JsonResponse{data: list<array{username: string, name: string, is_gold: bool}>}
     */
    public function searchPhotologs(Request $request, SearchPublicPhotologsByUsernameAction $action): JsonResponse
    {
        $q = (string) $request->query('q', '');
        $users = $action->execute($q);

        return response()->json([
            'data' => $users->map(static fn (User $u): array => [
                'username' => $u->username,
                'name' => $u->name,
                'is_gold' => (bool) $u->is_gold,
            ])->values()->all(),
        ]);
    }

    public function show(
        Request $request,
        string $username,
        GetPublicProfileByUsernameAction $action,
        ProfileVisitRecorder $visitRecorder,
    ): PublicProfileResource {
        $user = $action->execute($username);
        $visitRecorder->recordIfEligible($request, $user);
        $user->loadCount('profileVisits');

        return new PublicProfileResource($user);
    }

    public function update(UpdateProfileRequest $request): UserResource
    {
        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(
            ['user_id' => $user->id],
            ['is_public' => true],
        );

        $validated = $request->validated();
        if (array_key_exists('theme_config', $validated)) {
            $profile->theme_config = ProfileThemeResolver::mergePatch(
                is_array($profile->theme_config) ? $profile->theme_config : [],
                $validated['theme_config'],
            );
            if (is_array($profile->theme_config) && isset($profile->theme_config['tagline']) && is_string($profile->theme_config['tagline'])) {
                $tc = $profile->theme_config;
                $tc['tagline'] = strip_tags($tc['tagline']);
                $profile->theme_config = $tc;
            }
            unset($validated['theme_config']);
        }

        if (array_key_exists('language', $validated)) {
            $user->language = $validated['language'];
            unset($validated['language']);
        }

        if ($validated !== []) {
            $profile->fill($validated);
        }

        $profile->save();
        $user->save();

        return new UserResource($user->fresh(['profile']));
    }

    public function storeBanner(StoreProfileBannerRequest $request, MediaService $mediaService): JsonResponse
    {
        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(
            ['user_id' => $user->id],
            ['is_public' => true],
        );

        /** @var \Illuminate\Http\UploadedFile $image */
        $image = $request->file('image');

        $oldId = null;
        if (is_array($profile->theme_config)) {
            $raw = $profile->theme_config['banner_media_asset_id'] ?? null;
            $oldId = is_numeric($raw) ? (int) $raw : null;
        }

        $asset = $mediaService->storeProfileBannerOriginal($user, $image);

        if ($oldId !== null && $oldId !== $asset->id) {
            ProfileThemeResolver::deleteBannerAssetIfOwned($user, $oldId);
        }

        $profile->theme_config = ProfileThemeResolver::mergePatch(
            is_array($profile->theme_config) ? $profile->theme_config : [],
            ['banner_media_asset_id' => $asset->id],
        );
        $profile->save();

        return response()->json([
            'data' => [
                'banner_url' => $mediaService->publicUrl($asset),
                'banner_media_asset_id' => $asset->id,
            ],
        ], 201);
    }

    public function storeThemeBackground(StoreProfileThemeBackgroundRequest $request, MediaService $mediaService): JsonResponse
    {
        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(
            ['user_id' => $user->id],
            ['is_public' => true],
        );

        /** @var \Illuminate\Http\UploadedFile $image */
        $image = $request->file('image');

        $asset = $mediaService->storeProfileThemeBackgroundOriginal($user, $image);
        $url = $mediaService->publicUrl($asset);

        $profile->theme_config = ProfileThemeResolver::mergePatch(
            is_array($profile->theme_config) ? $profile->theme_config : [],
            ['background_image_url' => $url],
        );
        $profile->save();

        return response()->json([
            'data' => [
                'background_image_url' => $url,
            ],
        ], 201);
    }
}
