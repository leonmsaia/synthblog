<?php

declare(strict_types=1);

namespace App\Support;

final class ActivityType
{
    public const POST_CREATED = 'post_created';

    public const COMMENT_CREATED = 'comment_created';

    public const FAVORITED = 'favorited';

    public const GUESTBOOK_SIGNED = 'guestbook_signed';
}
