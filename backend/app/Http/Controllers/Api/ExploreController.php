<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Explore\Actions\ListFeaturedPhotologsAction;
use App\Domains\Explore\Actions\ListLatestPostsAction;
use App\Domains\Explore\Actions\ListPopularPostsAction;
use App\Domains\Explore\Actions\PickRandomActivePhotologAction;
use App\Domains\Profiles\Services\PhotologActivityPresenter;
use App\Models\Post;
use App\Domains\Feed\Actions\BuildAuthenticatedFeedAction;
use App\Domains\Feed\Actions\GetFavoritesFeedAction;
use App\Http\Controllers\Controller;
use App\Http\Resources\FeaturedPhotologResource;
use App\Http\Resources\PostResource;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ExploreController extends Controller
{
    public function feed(Request $request, BuildAuthenticatedFeedAction $action): AnonymousResourceCollection
    {
        $perPage = $this->perPage($request);
        $page = max(1, (int) $request->query('page', 1));

        return PostResource::collection(
            $action->execute($request->user(), $perPage, $page),
        );
    }

    public function favoritesFeed(Request $request, GetFavoritesFeedAction $action): AnonymousResourceCollection
    {
        $perPage = $this->favoritesFeedPerPage($request);
        $page = max(1, (int) $request->query('page', 1));

        return PostResource::collection(
            $action->execute($request->user(), $perPage, $page),
        );
    }

    public function latest(Request $request, ListLatestPostsAction $action): AnonymousResourceCollection
    {
        return PostResource::collection($action->execute($this->perPage($request)));
    }

    public function popular(Request $request, ListPopularPostsAction $action): AnonymousResourceCollection
    {
        return PostResource::collection($action->execute($this->perPage($request)));
    }

    /**
     * Active photologs (recent posts in a short window) — simple discovery for home / empty states.
     */
    public function featured(Request $request, ListFeaturedPhotologsAction $action): AnonymousResourceCollection
    {
        $limit = min(24, max(1, (int) $request->query('limit', 12)));

        return FeaturedPhotologResource::collection($action->execute($limit));
    }

    /**
     * Stumble into a photolog with recent public activity (early-web “random” link).
     */
    public function randomProfile(PickRandomActivePhotologAction $action): JsonResponse
    {
        $user = $action->execute();
        if ($user === null) {
            return response()->json(['message' => 'No photologs available'], 404);
        }

        $user->loadMissing('profile', 'userSetting');

        $latestPostRaw = Post::query()
            ->where('user_id', $user->id)
            ->where('is_hidden', false)
            ->max(DB::raw('coalesce(published_at, created_at)'));

        $latestAt = null;
        if ($latestPostRaw !== null) {
            $latestAt = Carbon::parse($latestPostRaw)->utc()->toIso8601String();
        }
        $tz = is_string($user->timezone) && $user->timezone !== ''
            ? $user->timezone
            : (string) config('app.timezone', 'UTC');
        $photologActivity = PhotologActivityPresenter::fromLatestTimestamp(
            $latestPostRaw !== null ? (string) $latestPostRaw : null,
            $tz,
        );

        return response()->json([
            'data' => [
                'username' => $user->username,
                'latest_post_at' => $latestAt,
                'photolog_activity' => $photologActivity,
            ],
        ]);
    }

    private function perPage(Request $request): int
    {
        $v = (int) $request->query('per_page', 15);

        return min(50, max(1, $v));
    }

    private function favoritesFeedPerPage(Request $request): int
    {
        $v = (int) $request->query('per_page', 20);

        return min(50, max(1, $v));
    }
}
