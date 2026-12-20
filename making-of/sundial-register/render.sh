#!/usr/bin/env bash
set -euo pipefail
here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
blender -b -t "${BLENDER_THREADS:-4}" --python "$here/model.py" -- "$tmp"
for asset in dial blade tab; do
  MAGICK_THREAD_LIMIT=1 convert "$tmp/$asset.png" -strip -define webp:method=5 -quality 84 "$here/assets/$asset.webp"
done
node "$here/bundle.mjs"
