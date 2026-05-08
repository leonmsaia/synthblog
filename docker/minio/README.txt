MinIO (S3-compatible) — local development notes
================================================

1. Default credentials are defined in docker-compose.yml (MINIO_ROOT_USER / MINIO_ROOT_PASSWORD).

2. Create a bucket for uploads (example: "synthblog") via the MinIO Console (port 9001) or mc CLI.

3. Laravel uses the "s3" disk in config/filesystems.php with AWS_* and AWS_ENDPOINT env vars
   pointing at this MinIO instance (path-style endpoints enabled for MinIO).
