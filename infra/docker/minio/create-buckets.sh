#!/bin/sh
set -e

echo "Waiting for MinIO to be ready..."
sleep 2

# Configure mc alias
mc alias set local http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"

# Create buckets
echo "Creating buckets..."

mc mb --ignore-existing local/documents
mc mb --ignore-existing local/avatars
mc mb --ignore-existing local/reports
mc mb --ignore-existing local/exports

# Set public read policy for avatars
mc anonymous set download local/avatars

echo "✅ MinIO buckets created: documents, avatars, reports, exports"
echo "✅ avatars bucket set to public read"
