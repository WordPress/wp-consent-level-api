#!/bin/bash
# Checks that the version is the same everywhere and has a changelog entry.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

header=$(sed -nE 's/^ \* Version: +([0-9.]+).*/\1/p' wp-consent-api.php)
constant=$(sed -nE "s/.*'WP_CONSENT_API_VERSION', '([0-9.]+)'.*/\1/p" inc/class-wp-consent-api.php)
stable=$(sed -nE 's/^Stable tag: *([0-9.]+).*/\1/p' readme.txt)
changelog=$(sed -nE '/^== Changelog ==/,$ s/^= ([0-9.]+) =.*/\1/p' readme.txt | sed -n 1p)

echo "Plugin header: $header, constant: $constant, stable tag: $stable, changelog: $changelog"
if [ -z "$header" ] || [ "$header" != "$constant" ] || [ "$header" != "$stable" ] || [ "$header" != "$changelog" ]; then
  echo "Error: the versions differ."
  exit 1
fi
