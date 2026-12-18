#!/usr/bin/env bash

set -e

# Check arguments
if [ "$#" -ne 1 ]; then
  echo -e "Usage: $0 <version>\n\nExample: $0 1.2.3\n         $0 1.2.3-beta.1 (pre-release for testers)"
  exit 1
fi

# Pre-releases keep the version of the upcoming release in the app, as Apple only accepts numbers
app_version="${1%%-*}"

# Update app.json with the new version
jq --arg version "$app_version" '.expo.version = $version' app.json > tmp.json
mv tmp.json app.json

# Update package.json
jq --arg version "$app_version" '.version = $version' package.json > tmp.json
mv tmp.json package.json
# Update package-lock.json
jq --arg version "$app_version" '.version = $version' package-lock.json > tmp.json
mv tmp.json package-lock.json
jq --arg version "$app_version" '.packages."".version = $version' package-lock.json > tmp.json
mv tmp.json package-lock.json

# Commit changes
git add app.json package.json package-lock.json
git commit -m "chore: prepare for v$app_version" || true

# Create signed git tag
git tag -s "v$1" -m "Release v$1"