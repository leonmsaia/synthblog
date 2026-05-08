Domain: Media
================

Services/
  MediaService — uploads post images to the configured Laravel filesystem disk (S3 / MinIO in dev),
  persists MySQL `media_assets` rows, resolves public URLs, deletes objects when a post is removed.

Models live under App\Models (MediaAsset). No binary data in MongoDB.
