#!/bin/bash
set -euo pipefail

# Deletes the Nx remote cache entries no job has used for more than a number of
# days. The cache server touches every entry it serves and writes every entry it
# stores, and a restore keeps each file's time, so an entry's modification time
# is the last time any job used it. A job that runs only the affected tasks
# keeps the entries of the others, and the cache does not grow without bound.
#
# INPUTS:
# $1: cache_dir (required) - The Nx remote cache folder.
# $2: max_age_days (required) - Entries unused for longer are deleted.

cache_dir="${1:?cache_dir argument is required}"
max_age_days="${2:?max_age_days argument is required}"

if ! [[ "$max_age_days" =~ ^[1-9][0-9]*$ ]]; then
  echo "::error::max_age_days must be a positive integer (got '$max_age_days')."
  exit 1
fi

mkdir -p "$cache_dir"
before=$(find "$cache_dir" -name '*.tar' | wc -l)
find "$cache_dir" -name '*.tar' -mmin "+$((max_age_days * 1440))" -delete
after=$(find "$cache_dir" -name '*.tar' | wc -l)
echo "Kept $after of $before Nx cache entries, dropping those unused for more than $max_age_days days ($(du -sh "$cache_dir" | cut -f1))."
