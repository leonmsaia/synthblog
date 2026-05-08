<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Domains\Admin\Actions\DeleteUserAction;
use App\Domains\Admin\Actions\ListUsersAction;
use App\Domains\Admin\Actions\ShowUserAction;
use App\Domains\Admin\Actions\UpdateUserAction;
use App\Domains\Admin\Requests\UpdateAdminUserRequest;
use App\Domains\Moderation\Actions\BanUserAction;
use App\Domains\Moderation\Actions\UnbanUserAction;
use App\Domains\Moderation\Requests\BanUserRequest;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminUserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;

class AdminUserController extends Controller
{
    public function index(Request $request, ListUsersAction $action): AnonymousResourceCollection
    {
        $perPage = $this->perPage($request);
        $page = max(1, (int) $request->query('page', 1));
        $search = $request->query('q');
        $search = is_string($search) ? $search : null;
        $withTrashed = filter_var($request->query('with_trashed', false), FILTER_VALIDATE_BOOL);

        return AdminUserResource::collection(
            $action->execute($search, $withTrashed, $perPage, $page)
        );
    }

    public function show(int $id, ShowUserAction $action): AdminUserResource|JsonResponse
    {
        $user = $action->execute($id);
        if ($user === null) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        return new AdminUserResource($user);
    }

    public function update(
        UpdateAdminUserRequest $request,
        User $targetUser,
        UpdateUserAction $action,
    ): AdminUserResource {
        $data = $request->validated();
        $user = $action->execute($request->user(), $targetUser, $data);

        return new AdminUserResource($user);
    }

    public function ban(BanUserRequest $request, User $targetUser, BanUserAction $action): AdminUserResource
    {
        $data = $request->validated();
        $until = isset($data['banned_until']) && is_string($data['banned_until'])
            ? Carbon::parse($data['banned_until'])
            : null;
        $user = $action->execute(
            $request->user(),
            $targetUser,
            isset($data['reason']) ? (string) $data['reason'] : null,
            $until,
        );

        return new AdminUserResource($user);
    }

    public function unban(Request $request, User $targetUser, UnbanUserAction $action): AdminUserResource
    {
        return new AdminUserResource($action->execute($request->user(), $targetUser));
    }

    public function destroy(Request $request, int $id, ShowUserAction $show, DeleteUserAction $action): Response|JsonResponse
    {
        $user = $show->execute($id);
        if ($user === null) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        $action->execute($request->user(), $user);

        return response()->noContent();
    }

    private function perPage(Request $request): int
    {
        $v = (int) $request->query('per_page', 20);

        return min(100, max(1, $v));
    }
}
