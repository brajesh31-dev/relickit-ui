#!/usr/bin/env bash
set -euo pipefail
here=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
blender -b -t "${BLENDER_THREADS:-4}" --python "$here/model.py" -- "$tmp"
for asset in body beam pan-0 pan-1 thumb; do
  convert "$tmp/$asset.png" -strip -define webp:method=6 -quality 84 "$here/assets/$asset.webp"
done
node "$here/bundle.mjs"
