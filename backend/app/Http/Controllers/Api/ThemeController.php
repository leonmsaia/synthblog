<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Profiles\Services\ProfileThemeResolver;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreThemeRequest;
use App\Http\Resources\ThemeResource;
use App\Http\Resources\UserResource;
use App\Models\Theme;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class ThemeController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 18)));
        $page = max(1, (int) $request->query('page', 1));

        $paginator = Theme::query()
            ->where('is_public', true)
            ->with('user')
            ->latest('id')
            ->paginate(perPage: $perPage, page: $page);

        return ThemeResource::collection($paginator);
    }

    public function show(Request $request, Theme $theme): ThemeResource
    {
        $this->authorizeView($request, $theme);
        $theme->loadMissing('user');

        return new ThemeResource($theme);
    }

    public function store(StoreThemeRequest $request): ThemeResource
    {
        $validated = $request->validated();
        /** @var array<string, mixed> $rawConfig */
        $rawConfig = $validated['config'];
        $config = ProfileThemeResolver::mergePatch([], $rawConfig);
        $config['banner_media_asset_id'] = null;

        $theme = Theme::query()->create([
            'user_id' => $request->user()->id,
            'name' => $validated['name'],
            'config' => $config,
            'is_public' => (bool) ($validated['is_public'] ?? false),
        ]);
        $theme->load('user');

        return new ThemeResource($theme);
    }

    public function apply(Request $request, Theme $theme): UserResource
    {
        $this->authorizeView($request, $theme);

        $user = $request->user();
        $profile = $user->profile()->firstOrCreate(
            ['user_id' => $user->id],
            ['is_public' => true],
        );

        /** @var array<string, mixed> $fromTheme */
        $fromTheme = is_array($theme->config) ? $theme->config : [];
        $fromTheme['banner_media_asset_id'] = null;

        $profile->theme_config = ProfileThemeResolver::mergePatch(
            is_array($profile->theme_config) ? $profile->theme_config : [],
            $fromTheme,
        );
        $profile->save();

        return new UserResource($user->fresh(['profile']));
    }

    private function authorizeView(Request $request, Theme $theme): void
    {
        if ($theme->is_public) {
            return;
        }
        if ($request->user()?->id === $theme->user_id) {
            return;
        }
        throw new NotFoundHttpException;
    }
}
