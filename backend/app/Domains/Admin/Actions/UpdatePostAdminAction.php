<?php

declare(strict_types=1);

namespace App\Domains\Admin\Actions;

use App\Domains\Admin\Support\AdminAudit;
use App\Models\Post;
use App\Models\User;
use App\Support\FeedCache;

class UpdatePostAdminAction
{
    /**
     * @param  array{caption?: string|null, is_listed?: bool, is_commentable?: bool, variants_generated?: bool, variants_failed?: bool}  $data
     */
    public function execute(User $actor, Post $post, array $data): Post
    {
        $updates = [];
        if (array_key_exists('caption', $data)) {
            $updates['caption'] = $data['caption'];
        }
        if (array_key_exists('is_listed', $data)) {
            $updates['is_listed'] = (bool) $data['is_listed'];
        }
        if (array_key_exists('is_commentable', $data)) {
            $updates['is_commentable'] = (bool) $data['is_commentable'];
        }
        if (array_key_exists('variants_generated', $data)) {
            $updates['variants_generated'] = (bool) $data['variants_generated'];
        }
        if (array_key_exists('variants_failed', $data)) {
            $updates['variants_failed'] = (bool) $data['variants_failed'];
        }

        if ($updates !== []) {
            $post->update($updates);
            FeedCache::bump();
        }

        AdminAudit::log($actor, 'admin_post_updated', 'post', $post->id);

        return $post->fresh();
    }
}
