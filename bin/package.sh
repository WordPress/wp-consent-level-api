#!/bin/bash
# Copies the files of a release to <target>/wp-consent-api. This list decides
# what users get; everything else in the repository is for development.
#
# Usage: bin/package.sh <target>
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET="${1:?Usage: bin/package.sh <target>}/wp-consent-api"

if [ -e "$TARGET" ]; then
  echo "Error: $TARGET already exists."
  exit 1
fi
mkdir -p "$TARGET"
for item in LICENSE assets inc composer.json readme.md readme.txt wp-consent-api.php; do
  cp -R "$ROOT/$item" "$TARGET/"
done
find "$TARGET" -name .DS_Store -delete
