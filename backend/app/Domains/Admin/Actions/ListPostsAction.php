<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Models\Post;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class ListPostsAction
{
    /**
     * @return LengthAwarePaginator<int, Post>
     */
    public function execute(?string $search, bool $withTrashed, int $perPage, int $page): LengthAwarePaginator
    {
        $q = Post::query()
            ->with(['user' => static function ($rel): void {
                $rel->withTrashed();
            }])
            ->orderByDesc('id');

        if ($withTrashed) {
            $q->withTrashed();
        }

        if ($search !== null && $search !== '') {
            $term = '%'.$search.'%';
            $q->where(function (Builder $b) use ($term): void {
                $b->where('caption', 'like', $term)
                    ->orWhereHas('user', function (Builder $u) use ($term): void {
                        $u->withTrashed()->where('username', 'like', $term);
                    });
            });
        }

        return $q->paginate($perPage, ['*'], 'page', $page);
    }
}
