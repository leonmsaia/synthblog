<?php

declare(strict_types=1);

namespace App\Domains\Media\Services;

use App\Models\MediaAsset;
use App\Models\Post;
use App\Models\User;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Drivers\Gd\Driver as GdDriver;
use Intervention\Image\Drivers\Imagick\Driver as ImagickDriver;
use Intervention\Image\ImageManager;
use Intervention\Image\Interfaces\ImageInterface;

class MediaService
{
    public function __construct(
        private readonly string $diskName,
    ) {
    }

    public static function fromConfig(): self
    {
        return new self((string) config('posts.media_disk', config('filesystems.default', 'local')));
    }

    /**
     * Store original bytes only and create the original {@see MediaAsset} row.
     * Thumb/medium/blur are produced asynchronously by {@see GenerateMediaVariantsJob}.
     *
     * Paths: posts/{user_id}/{uuid}_orig.{jpg|png|gif|webp}
     */
    public function storePostOriginalOnly(User $user, Post $post, UploadedFile $image): MediaAsset
    {
        $realPath = $image->getRealPath();
        if (! is_string($realPath) || ! is_file($realPath)) {
            throw new \RuntimeException('Invalid upload path.');
        }

        $disk = Storage::disk($this->diskName);
        $uuid = Str::uuid()->toString();
        $dir = sprintf('posts/%d', $user->id);
        $base = sprintf('%s/%s', $dir, $uuid);

        $info = @getimagesize($realPath);
        if ($info === false) {
            throw new \RuntimeException('Could not read image dimensions or format.');
        }

        /** @var int $imagetype */
        $imagetype = $info[2];
        $family = match ($imagetype) {
            IMAGETYPE_JPEG => 'jpeg',
            IMAGETYPE_PNG => 'png',
            IMAGETYPE_GIF => 'gif',
            IMAGETYPE_WEBP => 'webp',
            default => throw new \RuntimeException('Unsupported image type. Use JPEG, PNG, GIF, or WebP.'),
        };

        $origExt = match ($family) {
            'jpeg' => 'jpg',
            'png' => 'png',
            'gif' => 'gif',
            'webp' => 'webp',
        };

        $origMime = match ($family) {
            'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'gif' => 'image/gif',
            'webp' => 'image/webp',
        };

        $origPath = $base.'_orig.'.$origExt;

        // Original: byte-for-byte copy (preserves GIF animation, avoids re-encoding JPEG/PNG).
        $origBytes = (string) file_get_contents($realPath);
        if ($origBytes === '') {
            throw new \RuntimeException('Empty upload.');
        }
        if ($disk->put($origPath, $origBytes, ['visibility' => 'public']) === false) {
            throw new \RuntimeException('Could not store original image.');
        }

        /** @var int $origW */
        $origW = (int) $info[0];
        /** @var int $origH */
        $origH = (int) $info[1];

        return MediaAsset::query()->create([
            'user_id' => $user->id,
            'post_id' => $post->id,
            'variant' => MediaAsset::VARIANT_ORIGINAL,
            'disk' => $this->diskName,
            'path' => $origPath,
            'mime_type' => $origMime,
            'byte_size' => strlen($origBytes),
            'width' => $origW,
            'height' => $origH,
            'aspect_ratio' => $this->aspectRatioFromDimensions($origW, $origH),
            'orientation' => $this->orientationLabel($origW, $origH),
            'metadata' => [],
        ]);
    }

    /**
     * Banner de perfil (sin post, sin variantes async). Ruta: profiles/banners/{user_id}/{uuid}_orig.ext
     */
    public function storeProfileBannerOriginal(User $user, UploadedFile $image): MediaAsset
    {
        $realPath = $image->getRealPath();
        if (! is_string($realPath) || ! is_file($realPath)) {
            throw new \RuntimeException('Invalid upload path.');
        }

        $disk = Storage::disk($this->diskName);
        $uuid = Str::uuid()->toString();
        $dir = sprintf('profiles/banners/%d', $user->id);
        $base = sprintf('%s/%s', $dir, $uuid);

        $info = @getimagesize($realPath);
        if ($info === false) {
            throw new \RuntimeException('Could not read image dimensions or format.');
        }

        /** @var int $imagetype */
        $imagetype = $info[2];
        $family = match ($imagetype) {
            IMAGETYPE_JPEG => 'jpeg',
            IMAGETYPE_PNG => 'png',
            IMAGETYPE_GIF => 'gif',
            IMAGETYPE_WEBP => 'webp',
            default => throw new \RuntimeException('Unsupported image type. Use JPEG, PNG, GIF, or WebP.'),
        };

        $origExt = match ($family) {
            'jpeg' => 'jpg',
            'png' => 'png',
            'gif' => 'gif',
            'webp' => 'webp',
        };

        $origMime = match ($family) {
            'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'gif' => 'image/gif',
            'webp' => 'image/webp',
        };

        $origPath = $base.'_orig.'.$origExt;

        $origBytes = (string) file_get_contents($realPath);
        if ($origBytes === '') {
            throw new \RuntimeException('Empty upload.');
        }
        if ($disk->put($origPath, $origBytes, ['visibility' => 'public']) === false) {
            throw new \RuntimeException('Could not store banner image.');
        }

        /** @var int $origW */
        $origW = (int) $info[0];
        /** @var int $origH */
        $origH = (int) $info[1];

        return MediaAsset::query()->create([
            'user_id' => $user->id,
            'post_id' => null,
            'variant' => MediaAsset::VARIANT_ORIGINAL,
            'disk' => $this->diskName,
            'path' => $origPath,
            'mime_type' => $origMime,
            'byte_size' => strlen($origBytes),
            'width' => $origW,
            'height' => $origH,
            'aspect_ratio' => $this->aspectRatioFromDimensions($origW, $origH),
            'orientation' => $this->orientationLabel($origW, $origH),
            'metadata' => ['purpose' => 'profile_banner'],
        ]);
    }

    /**
     * Textura de fondo del photolog (sin post, sin variantes). Ruta: profiles/theme-tiles/{user_id}/{uuid}_orig.ext
     */
    public function storeProfileThemeBackgroundOriginal(User $user, UploadedFile $image): MediaAsset
    {
        $realPath = $image->getRealPath();
        if (! is_string($realPath) || ! is_file($realPath)) {
            throw new \RuntimeException('Invalid upload path.');
        }

        $disk = Storage::disk($this->diskName);
        $uuid = Str::uuid()->toString();
        $dir = sprintf('profiles/theme-tiles/%d', $user->id);
        $base = sprintf('%s/%s', $dir, $uuid);

        $info = @getimagesize($realPath);
        if ($info === false) {
            throw new \RuntimeException('Could not read image dimensions or format.');
        }

        /** @var int $imagetype */
        $imagetype = $info[2];
        $family = match ($imagetype) {
            IMAGETYPE_JPEG => 'jpeg',
            IMAGETYPE_PNG => 'png',
            IMAGETYPE_GIF => 'gif',
            IMAGETYPE_WEBP => 'webp',
            default => throw new \RuntimeException('Unsupported image type. Use JPEG, PNG, GIF, or WebP.'),
        };

        $origExt = match ($family) {
            'jpeg' => 'jpg',
            'png' => 'png',
            'gif' => 'gif',
            'webp' => 'webp',
        };

        $origMime = match ($family) {
            'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'gif' => 'image/gif',
            'webp' => 'image/webp',
        };

        $origPath = $base.'_orig.'.$origExt;

        $origBytes = (string) file_get_contents($realPath);
        if ($origBytes === '') {
            throw new \RuntimeException('Empty upload.');
        }
        if ($disk->put($origPath, $origBytes, ['visibility' => 'public']) === false) {
            throw new \RuntimeException('Could not store theme background image.');
        }

        /** @var int $origW */
        $origW = (int) $info[0];
        /** @var int $origH */
        $origH = (int) $info[1];

        return MediaAsset::query()->create([
            'user_id' => $user->id,
            'post_id' => null,
            'variant' => MediaAsset::VARIANT_ORIGINAL,
            'disk' => $this->diskName,
            'path' => $origPath,
            'mime_type' => $origMime,
            'byte_size' => strlen($origBytes),
            'width' => $origW,
            'height' => $origH,
            'aspect_ratio' => $this->aspectRatioFromDimensions($origW, $origH),
            'orientation' => $this->orientationLabel($origW, $origH),
            'metadata' => ['purpose' => 'profile_theme_tile'],
        ]);
    }

    /**
     * Public URL for a stored asset (requires correct disk URL / endpoint in filesystems config).
     */
    public function publicUrl(MediaAsset $asset): string
    {
        return Storage::disk($asset->disk)->url($asset->path);
    }

    /**
     * Generate missing thumb / medium files and MediaAsset rows from an existing original.
     *
     * Idempotent: skips regeneration when variant rows have file on disk, aspect_ratio, orientation,
     * and blur_data_url. Safe to retry (heals orphan rows/files).
     */
    public function backfillVariantsForOriginal(MediaAsset $original): bool
    {
        if ($original->post_id === null) {
            throw new \InvalidArgumentException('Original asset has no post_id.');
        }

        $variant = $original->variant;
        if (! ($variant === null || $variant === '' || $variant === MediaAsset::VARIANT_ORIGINAL)) {
            throw new \InvalidArgumentException('Asset is not an original (variant must be null, empty, or "original").');
        }

        $stem = $this->variantStemFromOriginalPath($original->path);
        if ($stem === null) {
            throw new \RuntimeException('Could not derive variant paths from original path: '.$original->path);
        }

        $diskName = $original->disk;
        $disk = Storage::disk($diskName);
        if (! $disk->exists($original->path)) {
            throw new \RuntimeException('Original file missing on disk: '.$original->path);
        }

        $thumbPath = $stem.'_thumb.jpg';
        $mediumPath = $stem.'_medium.jpg';

        $thumbRow = MediaAsset::query()
            ->where('post_id', $original->post_id)
            ->where('variant', MediaAsset::VARIANT_THUMB)
            ->first();
        if ($thumbRow !== null && ! $disk->exists($thumbRow->path)) {
            $thumbRow->forceDelete();
            $thumbRow = null;
        }
        $mediumRow = MediaAsset::query()
            ->where('post_id', $original->post_id)
            ->where('variant', MediaAsset::VARIANT_MEDIUM)
            ->first();
        if ($mediumRow !== null && ! $disk->exists($mediumRow->path)) {
            $mediumRow->forceDelete();
            $mediumRow = null;
        }

        if ($thumbRow === null && $disk->exists($thumbPath)) {
            $disk->delete($thumbPath);
        }
        if ($mediumRow === null && $disk->exists($mediumPath)) {
            $disk->delete($mediumPath);
        }

        $thumbComplete = $this->variantRowComplete($thumbRow, $disk);
        $mediumComplete = $this->variantRowComplete($mediumRow, $disk);

        if ($thumbComplete && $mediumComplete) {
            $this->syncOriginalBlurMetadata($original);
            $this->markPostVariantsGenerated((int) $original->post_id);

            return false;
        }

        $bytes = $disk->get($original->path);
        if ($bytes === '') {
            throw new \RuntimeException('Original file is empty.');
        }

        $tmp = tempnam(sys_get_temp_dir(), 'sb_var_');
        if ($tmp === false) {
            throw new \RuntimeException('Could not create temp file.');
        }

        $created = false;

        try {
            if (file_put_contents($tmp, $bytes) === false) {
                throw new \RuntimeException('Could not write temp file.');
            }

            if (@getimagesize($tmp) === false) {
                throw new \RuntimeException('Could not read image dimensions or format.');
            }

            $manager = $this->imageManager();
            $thumbW = (int) config('posts.image_variants.thumb_width', 100);
            $thumbH = (int) config('posts.image_variants.thumb_height', 75);
            $mediumMaxW = (int) config('posts.image_variants.medium_max_width', 640);
            $targetThumb = (int) config('posts.image_variants.target_thumb_bytes', 30 * 1024);
            $targetMedium = (int) config('posts.image_variants.target_medium_bytes', 300 * 1024);
            $jpegMime = 'image/jpeg';

            $needsBlur = ! $thumbComplete || ! $mediumComplete;
            $blurMeta = [];
            if ($needsBlur) {
                $blurDataUrl = $this->buildBlurDataUrl($manager, $tmp, $thumbW, $thumbH);
                $blurMeta = ['blur_data_url' => $blurDataUrl];
            } elseif ($thumbRow !== null && is_array($thumbRow->metadata)) {
                $b = $thumbRow->metadata['blur_data_url'] ?? null;
                if (is_string($b) && $b !== '') {
                    $blurMeta = ['blur_data_url' => $b];
                }
            }

            if (! $thumbComplete) {
                if (MediaAsset::query()
                    ->where('post_id', $original->post_id)
                    ->where('variant', MediaAsset::VARIANT_THUMB)
                    ->exists()) {
                    $thumbComplete = true;
                } else {
                    $thumbImg = $manager->read($tmp)->orient()->cover($thumbW, $thumbH);
                    $thumbBody = $this->encodeJpegNearTargetBytes($thumbImg, $targetThumb);
                    if ($disk->put($thumbPath, $thumbBody, ['visibility' => 'public']) === false) {
                        throw new \RuntimeException('Could not store thumbnail.');
                    }
                    $tw = $thumbImg->width();
                    $th = $thumbImg->height();
                    MediaAsset::query()->create([
                        'user_id' => $original->user_id,
                        'post_id' => $original->post_id,
                        'variant' => MediaAsset::VARIANT_THUMB,
                        'disk' => $diskName,
                        'path' => $thumbPath,
                        'mime_type' => $jpegMime,
                        'byte_size' => strlen($thumbBody),
                        'width' => $tw,
                        'height' => $th,
                        'aspect_ratio' => $this->aspectRatioFromDimensions($tw, $th),
                        'orientation' => $this->orientationLabel($tw, $th),
                        'metadata' => $blurMeta,
                    ]);
                    $created = true;
                    $thumbComplete = true;
                }
            }

            if (! $mediumComplete) {
                if (MediaAsset::query()
                    ->where('post_id', $original->post_id)
                    ->where('variant', MediaAsset::VARIANT_MEDIUM)
                    ->exists()) {
                    $mediumComplete = true;
                } else {
                    $mediumImg = $manager->read($tmp)->orient()->scaleDown(width: $mediumMaxW);
                    $mediumBody = $this->encodeJpegNearTargetBytes($mediumImg, $targetMedium);
                    if ($disk->put($mediumPath, $mediumBody, ['visibility' => 'public']) === false) {
                        throw new \RuntimeException('Could not store medium image.');
                    }
                    $mw = $mediumImg->width();
                    $mh = $mediumImg->height();
                    MediaAsset::query()->create([
                        'user_id' => $original->user_id,
                        'post_id' => $original->post_id,
                        'variant' => MediaAsset::VARIANT_MEDIUM,
                        'disk' => $diskName,
                        'path' => $mediumPath,
                        'mime_type' => $jpegMime,
                        'byte_size' => strlen($mediumBody),
                        'width' => $mw,
                        'height' => $mh,
                        'aspect_ratio' => $this->aspectRatioFromDimensions($mw, $mh),
                        'orientation' => $this->orientationLabel($mw, $mh),
                        'metadata' => $blurMeta,
                    ]);
                    $created = true;
                    $mediumComplete = true;
                }
            }

            if ($blurMeta !== []) {
                $original->refresh();
                $origMeta = is_array($original->metadata) ? $original->metadata : [];
                if (! isset($origMeta['blur_data_url'])) {
                    $original->update([
                        'metadata' => array_merge($origMeta, $blurMeta),
                    ]);
                }
            }
        } finally {
            @unlink($tmp);
        }

        $thumbRow = MediaAsset::query()
            ->where('post_id', $original->post_id)
            ->where('variant', MediaAsset::VARIANT_THUMB)
            ->first();
        $mediumRow = MediaAsset::query()
            ->where('post_id', $original->post_id)
            ->where('variant', MediaAsset::VARIANT_MEDIUM)
            ->first();
        if ($this->variantRowComplete($thumbRow, $disk) && $this->variantRowComplete($mediumRow, $disk)) {
            $this->syncOriginalBlurMetadata($original);
            $this->markPostVariantsGenerated((int) $original->post_id);
        }

        return $created;
    }

    private function variantRowComplete(?MediaAsset $row, Filesystem $disk): bool
    {
        if ($row === null || ! $disk->exists($row->path)) {
            return false;
        }
        if ($row->aspect_ratio === null || $row->orientation === null) {
            return false;
        }
        if (! in_array($row->orientation, ['landscape', 'portrait', 'square'], true)) {
            return false;
        }
        $meta = $row->metadata;
        if (! is_array($meta) || ! isset($meta['blur_data_url']) || ! is_string($meta['blur_data_url']) || $meta['blur_data_url'] === '') {
            return false;
        }

        return true;
    }

    private function markPostVariantsGenerated(int $postId): void
    {
        Post::query()->whereKey($postId)->update([
            'variants_generated' => true,
            'variants_failed' => false,
        ]);
    }

    /**
     * Copy blur_data_url from thumb row onto original when missing (e.g. job ran before metadata sync).
     */
    private function syncOriginalBlurMetadata(MediaAsset $original): void
    {
        $original->refresh();
        $origMeta = is_array($original->metadata) ? $original->metadata : [];
        if (isset($origMeta['blur_data_url']) && is_string($origMeta['blur_data_url']) && $origMeta['blur_data_url'] !== '') {
            return;
        }

        $thumb = MediaAsset::query()
            ->where('post_id', $original->post_id)
            ->where('variant', MediaAsset::VARIANT_THUMB)
            ->first();
        if ($thumb === null || ! is_array($thumb->metadata)) {
            return;
        }
        $blur = $thumb->metadata['blur_data_url'] ?? null;
        if (! is_string($blur) || $blur === '') {
            return;
        }

        $original->update([
            'metadata' => array_merge($origMeta, ['blur_data_url' => $blur]),
        ]);
    }

    /**
     * Remove all stored files and DB rows for media linked to this post.
     */
    public function deleteAssetsForPost(Post $post): void
    {
        $assets = MediaAsset::query()->where('post_id', $post->id)->get();
        foreach ($assets as $asset) {
            Storage::disk($asset->disk)->delete($asset->path);
            $asset->forceDelete();
        }
    }

    /**
     * Path prefix for `_thumb.jpg` / `_medium.jpg` (without those suffixes).
     */
    private function variantStemFromOriginalPath(string $path): ?string
    {
        if (preg_match('#^(.*)_orig\.(jpe?g|png|gif|webp)$#i', $path, $matches) === 1) {
            return $matches[1];
        }

        $dir = pathinfo($path, PATHINFO_DIRNAME);
        $filename = pathinfo($path, PATHINFO_FILENAME);
        if ($filename === '' || $dir === '') {
            return null;
        }

        return $dir.'/'.$filename;
    }

    private function imageManager(): ImageManager
    {
        return extension_loaded('imagick')
            ? new ImageManager(new ImagickDriver)
            : new ImageManager(new GdDriver);
    }

    /**
     * Pick the highest JPEG quality in [50, 95] whose output size is <= $targetBytes (when possible).
     */
    private function encodeJpegNearTargetBytes(ImageInterface $image, int $targetBytes): string
    {
        $minQ = 60;
        $maxQ = 95;
        $lo = $minQ;
        $hi = $maxQ;
        $best = (string) $image->toJpeg($minQ);

        while ($lo <= $hi) {
            $mid = intdiv($lo + $hi, 2);
            $body = (string) $image->toJpeg($mid);
            if (strlen($body) <= $targetBytes) {
                $best = $body;
                $lo = $mid + 1;
            } else {
                $hi = $mid - 1;
            }
        }

        return $best;
    }

    private function aspectRatioFromDimensions(int $width, int $height): float
    {
        if ($height <= 0) {
            return 1.0;
        }

        return (float) round($width / $height, 6);
    }

    private function orientationLabel(int $width, int $height): string
    {
        $ratio = $width / max(1, $height);
        if (abs($ratio - 1.0) <= 0.02) {
            return 'square';
        }
        if ($width > $height) {
            return 'landscape';
        }

        return 'portrait';
    }

    /**
     * Tiny blurred JPEG as data URL (LQIP), derived from same crop as the thumbnail (EXIF-oriented).
     */
    private function buildBlurDataUrl(ImageManager $manager, string $realPath, int $thumbW, int $thumbH): string
    {
        $maxW = (int) config('posts.image_variants.blur_max_width', 24);
        $blurAmount = (int) config('posts.image_variants.blur_amount', 14);
        $blurQ = (int) config('posts.image_variants.blur_jpeg_quality', 42);

        $img = $manager->read($realPath)
            ->orient()
            ->cover($thumbW, $thumbH)
            ->scaleDown(width: $maxW)
            ->blur(max(1, min(30, $blurAmount)));

        $binary = (string) $img->toJpeg(max(25, min(70, $blurQ)));

        return 'data:image/jpeg;base64,'.base64_encode($binary);
    }
}
