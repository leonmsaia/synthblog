#!/bin/sh
# Idempotent: safe to run on every compose up. Creates the app bucket if missing.
set -eu

MINIO_ENDPOINT="${MINIO_ENDPOINT:-http://minio:9000}"
MC_ALIAS="${MC_ALIAS:-init}"
BUCKET="${MINIO_BUCKET:-synthblog}"

: "${MINIO_ROOT_USER:?MINIO_ROOT_USER is required}"
: "${MINIO_ROOT_PASSWORD:?MINIO_ROOT_PASSWORD is required}"

ok=0
i=0
while [ "$i" -lt 60 ]; do
  if mc alias set "$MC_ALIAS" "$MINIO_ENDPOINT" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" 2>/dev/null; then
    ok=1
    break
  fi
  i=$((i + 1))
  sleep 1
done

if [ "$ok" -ne 1 ]; then
  echo "MinIO not reachable at $MINIO_ENDPOINT after 60s" >&2
  exit 1
fi

if ! mc ls "$MC_ALIAS/$BUCKET" >/dev/null 2>&1; then
  mc mb "$MC_ALIAS/$BUCKET" || {
    mc ls "$MC_ALIAS/$BUCKET" >/dev/null 2>&1 || {
      echo "Failed to create bucket '$BUCKET'" >&2
      exit 1
    }
  }
fi

echo "Bucket '$BUCKET' is ready."
