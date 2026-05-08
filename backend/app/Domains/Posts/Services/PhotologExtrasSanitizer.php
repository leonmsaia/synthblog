<?php

declare(strict_types=1);

namespace App\Domains\Posts\Services;

use Illuminate\Support\Str;

/**
 * Optional Fotolog-era metadata on a single photo post.
 *
 * @param  array<string, mixed>|null  $raw
 * @return array<string, string>|null
 */
final class PhotologExtrasSanitizer
{
    private const MAX = [
        'title' => 120,
        'listening_to' => 120,
        'camera' => 120,
        'mood' => 64,
        'location' => 128,
        'dedicated_to' => 120,
    ];

    /**
     * @param  array<string, mixed>|null  $raw
     */
    public static function sanitize(?array $raw): ?array
    {
        if ($raw === null || $raw === []) {
            return null;
        }

        $out = [];
        foreach (self::MAX as $key => $maxLen) {
            if (! array_key_exists($key, $raw)) {
                continue;
            }
            $v = $raw[$key];
            if (! is_string($v)) {
                continue;
            }
            $s = trim(strip_tags($v));
            if ($s === '') {
                continue;
            }
            $out[$key] = Str::limit($s, $maxLen, '');
        }

        return $out === [] ? null : $out;
    }
}
