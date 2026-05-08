<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domains\Social\Actions\FollowUserAction;
use App\Domains\Social\Actions\UnfollowUserAction;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class FollowController extends Controller
{
    public function store(Request $request, string $username, FollowUserAction $action): Response
    {
        $action->execute($request->user(), $username);

        return response()->noContent();
    }

    public function destroy(Request $request, string $username, UnfollowUserAction $action): Response
    {
        $action->execute($request->user(), $username);

        return response()->noContent();
    }
}
