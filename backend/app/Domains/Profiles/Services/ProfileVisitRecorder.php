<?php

declare(strict_types=1);

namespace App\Domains\Profiles\Services;

use App\Models\ProfileVisit;
use App\Models\User;
use Illuminate\Http\Request;

class ProfileVisitRecorder
{
    public function recordIfEligible(Request $request, User $profileUser): void
    {
        $viewerId = $request->user()?->id;
        if ($viewerId !== null && (int) $viewerId === (int) $profileUser->id) {
            return;
        }

        $ip = $request->ip();
        $ipHash = hash('sha256', (string) config('app.key').'|'.($ip ?? 'unknown'));

        $visitorUserId = $viewerId !== null ? (int) $viewerId : null;

        $query = ProfileVisit::query()
            ->where('profile_user_id', $profileUser->id);

        if ($visitorUserId !== null) {
            $query->where('visitor_user_id', $visitorUserId);
        } else {
            $query->whereNull('visitor_user_id')->where('ip_hash', $ipHash);
        }

        $last = $query->orderByDesc('id')->first();

        $shouldRecord = $last === null
            || $last->created_at->lt(now()->subHour())
            || $last->ip_hash !== $ipHash;

        if (! $shouldRecord) {
            return;
        }

        ProfileVisit::query()->create([
            'profile_user_id' => $profileUser->id,
            'visitor_user_id' => $visitorUserId,
            'ip_hash' => $ipHash,
        ]);
    }
}
