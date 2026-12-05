#!/bin/bash
set -euo pipefail

# Creates the GitHub Release for a tag, with notes generated from its commits,
# and attaches the listed files.
#
# INPUTS:
# $1: version (required) - The released version number, without tag prefix.
# $2: tag_prefix (optional) - Prefix for the git tag. Default is "v".
# $3: files (required, may be empty) - The files to attach, separated by spaces
#     or new lines. Empty attaches nothing.
#
# Requires: GH_TOKEN with contents:write, gh CLI, the tag to exist.

if [ -z "${1:-}" ]; then
  echo "Error: version argument is required."
  exit 1
fi

if [ "$#" -lt 3 ]; then
  echo "Error: files argument is required (pass an empty string to attach nothing)."
  exit 1
fi

version="$1"
tag_prefix="${2:-v}"
tag="${tag_prefix}${version}"

# Word splitting is the list format: names are separated by spaces or new lines.
read -r -d '' -a files <<< "$3" || true

for file in "${files[@]}"; do
  if [ ! -s "$file" ]; then
    echo "Error: $file is missing or empty; refusing to attach it to $tag."
    exit 1
  fi
done

# Create the release for the tag, or upload to it if it already exists
# (idempotent for publish-job re-runs).
if gh release view "$tag" > /dev/null 2>&1; then
  if [ "${#files[@]}" -eq 0 ]; then
    echo "Release $tag already exists."
  else
    echo "Release $tag already exists; uploading ${files[*]}."
    gh release upload "$tag" "${files[@]}" --clobber
  fi
else
  gh release create "$tag" --verify-tag --generate-notes "${files[@]}"
fi
