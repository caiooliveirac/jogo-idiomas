#!/usr/bin/env bash
# Motor visual · envia um PNG para a URL de upload do Tripo (tripo_create_image_upload_grant). Uso: subir.sh <png> <upload_url> <owner_id>
set -euo pipefail
curl -sS -o /dev/null -w "%{http_code}\n" -X PUT -H "Content-Type: image/png" -H "If-None-Match: *" -H "X-Amz-Meta-Owner-User-Id: $3" --data-binary @"$1" "$2"
