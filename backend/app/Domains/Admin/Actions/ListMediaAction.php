<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Models\MediaAsset;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class ListMediaAction
{
    /**
     * @return LengthAwarePaginator<int, MediaAsset>
     */
    public function execute(?string $search, ?bool $orphansOnly, int $perPage, int $page): LengthAwarePaginator
    {
        $q = MediaAsset::query()
            ->with([
                'user' => static function ($rel): void {
                    $rel->withTrashed();
                },
                'post' => static function ($rel): void {
                    $rel->withTrashed();
                },
            ])
            ->orderByDesc('id');

        if ($orphansOnly === true) {
            $q->whereNull('post_id');
        }

        if ($search !== null && $search !== '') {
            $term = '%'.$search.'%';
            $q->where(function (Builder $b) use ($term): void {
                $b->where('path', 'like', $term)
                    ->orWhere('disk', 'like', $term)
                    ->orWhere('variant', 'like', $term);
            });
        }

        return $q->paginate($perPage, ['*'], 'page', $page);
    }
}
