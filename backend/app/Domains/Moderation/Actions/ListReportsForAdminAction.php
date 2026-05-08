<?php

declare(strict_types=1);

namespace App\Domains\Moderation\Actions;

use App\Models\Report;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ListReportsForAdminAction
{
    /**
     * @return LengthAwarePaginator<int, Report>
     */
    public function execute(?string $status, int $perPage, int $page): LengthAwarePaginator
    {
        $q = Report::query()
            ->with(['reporter' => static function ($rel): void {
                $rel->withTrashed();
            }])
            ->orderByDesc('id');

        if ($status !== null && $status !== '' && in_array($status, [
            Report::STATUS_PENDING,
            Report::STATUS_REVIEWED,
            Report::STATUS_DISMISSED,
        ], true)) {
            $q->where('status', $status);
        }

        return $q->paginate($perPage, ['*'], 'page', $page);
    }
}
