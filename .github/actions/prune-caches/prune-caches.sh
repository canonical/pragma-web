#!/bin/bash
set -euo pipefail

# Deletes the Actions caches nothing will restore again:
#
# 1. Every cache of a pull request that is no longer open. A cache is scoped
#    to its ref, so only that pull request could have restored it.
# 2. On every other ref, every cache superseded by a newer one of the same
#    family. A family is the key without its last segment (the lockfile hash
#    or the commit): setup-env restores the exact key or the newest entry of
#    the family, so an older entry of the family is never chosen.
#
# It prints every deletion and the cache usage before and after.
#
# INPUTS:
# $1: dry_run (required) - "true" deletes nothing and prints what it would do.
# Requires: GH_TOKEN with actions:write (read is enough for a dry run),
#   GITHUB_REPOSITORY, gh CLI, jq.

dry_run="${1:?dry_run argument is required}"
repo="${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"

if [ "$dry_run" != "true" ] && [ "$dry_run" != "false" ]; then
  echo "::error::dry_run must be 'true' or 'false' (got '$dry_run')."
  exit 1
fi

caches="$(gh api --paginate "repos/$repo/actions/caches?per_page=100" --jq '.actions_caches[]' | jq -s '.')"
open_prs="$(gh api --paginate "repos/$repo/pulls?state=open&per_page=100" --jq '.[].number' | jq -s '.')"

doomed="$(jq -r --argjson open "$open_prs" '
  map(. + {
    pr: (.ref | capture("^refs/pull/(?<n>[0-9]+)/") | .n | tonumber)?,
    family: (.key | sub("-[^-]*$"; ""))
  })
  | (map(select(.pr != null and (.pr as $n | $open | index($n) | not)))
     | map(. + {why: "pull request #\(.pr) is closed"})) as $closed
  | ($closed | map(.id)) as $closed_ids
  | (map(select(.id as $i | $closed_ids | index($i) | not))
     | group_by([.ref, .family])
     | map(sort_by(.created_at) | reverse | .[1:][]
           | . + {why: "superseded by a newer \(.family) entry on \(.ref)"})) as $stale
  | ($closed + $stale)[]
  | "\(.id)\t\(.size_in_bytes)\t\(.key)\t\(.why)"
' <<< "$caches")"

total_bytes="$(jq '[.[].size_in_bytes] | add // 0' <<< "$caches")"
count="$(jq 'length' <<< "$caches")"
freed=0
deleted=0
while IFS=$'\t' read -r id size key why; do
  [ -n "$id" ] || continue
  echo "Delete $key ($((size / 1048576)) MiB): $why"
  if [ "$dry_run" = "false" ]; then
    gh api --method DELETE "repos/$repo/actions/caches/$id" > /dev/null
  fi
  freed=$((freed + size))
  deleted=$((deleted + 1))
done <<< "$doomed"

gib() { awk -v b="$1" 'BEGIN { printf "%.2f GiB", b / 1073741824 }'; }
verb="Deleted"
[ "$dry_run" = "true" ] && verb="Would delete"
echo "$verb $deleted of $count caches, $(gib "$freed") of $(gib "$total_bytes"); $(gib $((total_bytes - freed))) remain."
