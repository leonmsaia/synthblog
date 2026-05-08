<?php

return [

    /*
    | Disk for post images (s3 / MinIO in Docker; public/local in tests).
    */
    'media_disk' => env('POST_MEDIA_DISK') ?: env('FILESYSTEM_DISK', 'local'),

    /*
    | Max upload size for post images (kilobytes; Laravel file rule).
    */
    'post_image_max_kb' => max(100, (int) env('POST_IMAGE_MAX_KB', 5120)),

    /*
    | Fallback cap when plan-specific limit is missing.
    */
    'default_max_posts_per_day' => max(1, (int) env('DEFAULT_MAX_POSTS_PER_DAY', 1)),

    /*
    | Per-plan daily caps. Map plan_key from subscriptions table -> daily max posts.
    */
    'daily_post_limits' => [
        'free' => max(1, (int) env('FREE_MAX_POSTS_PER_DAY', 1)),
        'gold' => max(1, (int) env('GOLD_MAX_POSTS_PER_DAY', 10)),
    ],

    /*
    | Distributed lock for publishing (Cache lock; use redis/file/database driver that supports locks).
    */
    'daily_post_lock_ttl' => max(1, (int) env('POST_DAILY_LOCK_TTL', 15)),

    'daily_post_lock_wait' => max(1, (int) env('POST_DAILY_LOCK_WAIT', 5)),

    /*
    | Thumbnail/medium: always JPEG. Original: preserved bytes for JPEG/PNG/GIF/WebP (GIF animation kept on original only).
    | Intervention Image reads GIF/WebP for variants using a single decoded frame where applicable.
    */
    'image_variants' => [
        'quality' => [
            'original' => max(50, min(100, (int) env('POST_IMAGE_QUALITY_ORIGINAL', 92))),
            'thumb' => max(50, min(100, (int) env('POST_IMAGE_QUALITY_THUMB', 82))),
            'medium' => max(50, min(100, (int) env('POST_IMAGE_QUALITY_MEDIUM', 86))),
        ],
        'thumb_width' => max(16, (int) env('POST_IMAGE_THUMB_WIDTH', 100)),
        'thumb_height' => max(16, (int) env('POST_IMAGE_THUMB_HEIGHT', 75)),
        'medium_max_width' => max(320, (int) env('POST_IMAGE_MEDIUM_MAX_WIDTH', 640)),
        /*
        | Target encoded JPEG sizes (bytes) for variant recompression (thumb/medium only).
        */
        'target_thumb_bytes' => max(5_000, (int) env('POST_IMAGE_TARGET_THUMB_BYTES', 30 * 1024)),
        'target_medium_bytes' => max(20_000, (int) env('POST_IMAGE_TARGET_MEDIUM_BYTES', 300 * 1024)),
        /*
        | Tiny LQIP-style JPEG (base64 data URL) stored on thumb row metadata.blur_data_url.
        */
        'blur_max_width' => max(8, (int) env('POST_IMAGE_BLUR_MAX_WIDTH', 24)),
        'blur_amount' => max(1, min(30, (int) env('POST_IMAGE_BLUR_AMOUNT', 14))),
        'blur_jpeg_quality' => max(25, min(70, (int) env('POST_IMAGE_BLUR_JPEG_QUALITY', 42))),
    ],

];
