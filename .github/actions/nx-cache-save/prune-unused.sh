#!/bin/bash
set -euo pipefail

# Deletes the Nx remote cache entries the job neither served nor stored. The
# cache server touches every entry it serves and writes every entry it stores,
# so an entry not modified since the job started was restored from an earlier
# commit and not used. Dropping it keeps the saved cache to what this commit
# needs, instead of growing with every restore.
#
# INPUTS:
# $1: cache_dir (required) - The Nx remote cache folder.
# $2: marker (required) - A file touched when the job's cache server started.

cache_dir="${1:?cache_dir argument is required}"
marker="${2:?marker argument is required}"

if [ ! -f "$marker" ]; then
  echo "::error::$marker is missing: the cache server was not started by setup-env, so the unused entries cannot be told apart."
  exit 1
fi

before=$(find "$cache_dir" -name '*.tar' | wc -l)
find "$cache_dir" -name '*.tar' ! -newer "$marker" -delete
after=$(find "$cache_dir" -name '*.tar' | wc -l)
echo "Kept $after of $before Nx cache entries: the ones this job used or produced ($(du -sh "$cache_dir" | cut -f1))."
