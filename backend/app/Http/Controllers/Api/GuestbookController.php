<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Guestbook\Actions\CreateGuestbookEntryAction;
use App\Domains\Guestbook\Actions\DeleteGuestbookEntryAction;
use App\Domains\Guestbook\Actions\ListGuestbookEntriesForUsernameAction;
use App\Domains\Guestbook\Requests\StoreGuestbookRequest;
use App\Http\Controllers\Controller;
use App\Http\Resources\GuestbookEntryResource;
use App\Models\GuestbookEntry;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class GuestbookController extends Controller
{
    public function index(
        Request $request,
        string $username,
        ListGuestbookEntriesForUsernameAction $action,
    ): AnonymousResourceCollection {
        $perPage = $this->perPage($request);

        return GuestbookEntryResource::collection(
            $action->execute($username, $perPage),
        );
    }

    public function store(
        StoreGuestbookRequest $request,
        string $username,
        CreateGuestbookEntryAction $action,
    ): JsonResponse {
        $entry = $action->execute(
            $username,
            $request->user(),
            $request->validated('body'),
        );

        return (new GuestbookEntryResource($entry))
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(
        Request $request,
        string $username,
        GuestbookEntry $guestbookEntry,
        DeleteGuestbookEntryAction $action,
    ): JsonResponse {
        $owner = User::query()->where('username', $username)->firstOrFail();
        $profile = $owner->profile()->firstOrFail();

        abort_unless($guestbookEntry->profile_id === $profile->id, 404);

        $this->authorize('delete', $guestbookEntry);

        $action->execute($guestbookEntry);

        return response()->json(['message' => __('Eliminado.')]);
    }

    private function perPage(Request $request): int
    {
        $default = (int) config('guestbook.per_page_default', 15);
        $max = (int) config('guestbook.per_page_max', 50);
        $v = (int) $request->query('per_page', $default);

        return min($max, max(1, $v));
    }
}
