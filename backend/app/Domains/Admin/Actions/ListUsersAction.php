<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class ListUsersAction
{
    /**
     * @return LengthAwarePaginator<int, User>
     */
    public function execute(?string $search, bool $withTrashed, int $perPage, int $page): LengthAwarePaginator
    {
        $q = User::query()->orderByDesc('id');

        if ($withTrashed) {
            $q->withTrashed();
        }

        if ($search !== null && $search !== '') {
            $term = '%'.$search.'%';
            $q->where(function (Builder $b) use ($term): void {
                $b->where('username', 'like', $term)
                    ->orWhere('email', 'like', $term)
                    ->orWhere('name', 'like', $term);
            });
        }

        return $q->paginate($perPage, ['*'], 'page', $page);
    }
}
