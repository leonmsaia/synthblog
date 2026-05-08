<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Domains\Moderation\Actions\HideCommentAction;
use App\Domains\Moderation\Actions\HideGuestbookEntryAction;
use App\Domains\Moderation\Actions\UnhideCommentAction;
use App\Domains\Moderation\Actions\UnhideGuestbookEntryAction;
use App\Domains\Moderation\Requests\ModerationReasonRequest;
use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\GuestbookEntry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminModerationContentController extends Controller
{
    public function hideComment(
        ModerationReasonRequest $request,
        Comment $comment,
        HideCommentAction $action,
    ): JsonResponse {
        $action->execute($request->user(), $comment, $request->validated('reason'));

        return response()->json(['message' => 'Comment hidden.']);
    }

    public function unhideComment(Request $request, Comment $comment, UnhideCommentAction $action): JsonResponse
    {
        $action->execute($request->user(), $comment);

        return response()->json(['message' => 'Comment visible.']);
    }

    public function hideGuestbookEntry(
        ModerationReasonRequest $request,
        GuestbookEntry $guestbookEntry,
        HideGuestbookEntryAction $action,
    ): JsonResponse {
        $action->execute($request->user(), $guestbookEntry, $request->validated('reason'));

        return response()->json(['message' => 'Guestbook entry hidden.']);
    }

    public function unhideGuestbookEntry(
        Request $request,
        GuestbookEntry $guestbookEntry,
        UnhideGuestbookEntryAction $action,
    ): JsonResponse {
        $action->execute($request->user(), $guestbookEntry);

        return response()->json(['message' => 'Guestbook entry visible.']);
    }
}
