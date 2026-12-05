#!/bin/bash

# Bumps, commits, tags and pushes a release, and rebases and retries when main
# moves during the run.
#
# A merge that lands on main while the release workflow runs makes the push of
# the version commit a non-fast-forward, which origin rejects. Instead of
# failing with nothing tagged, this script then fetches the new main, discards
# its local version commit and tag, resets to the new main and runs bump.sh
# again, so the new commits are part of the version and the changelog. It gives
# up after a bounded number of attempts.
#
# The commit and the tag are pushed in one atomic push: either both land or
# neither does, so origin never holds a release tag without its commit on main,
# or the reverse. VERSION is written to $GITHUB_OUTPUT only after that push has
# succeeded, so the publish job never sees a version whose tag is not on origin.
#
# A rejected push is retried only when main has moved. When it has not, the
# rejection has another cause (permissions, branch protection, network) that a
# retry cannot fix, and the script fails at once.
# INPUTS:
# $1: release_type (required) - "stable" or a pre-release identifier.
# $2: tag_prefix (optional, default "v") - Prefix of the release git tag.
# $3: force_publish (optional, default "false") - "true" bumps every package.
# $4: attempts (optional, default 3) - Bump-and-push attempts before giving up.
# $5: regenerate_command (required) - Regenerates the repository's release data;
#     bump.sh runs it on every attempt, so a retry regenerates on the new main.
# OUTPUTS:
# $GITHUB_OUTPUT: VERSION, the released version, once its commit and tag are pushed.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

release_type="${1:?release_type argument is required}"
tag_prefix="${2:-v}"
force_publish="${3:-false}"
attempts="${4:-3}"
regenerate_command="${5:?regenerate_command argument is required}"
remote="origin"
branch="main"

if ! [[ "$attempts" =~ ^[1-9][0-9]*$ ]]; then
  echo "::error::attempts must be a positive integer (got '$attempts')."
  exit 1
fi

for ((attempt = 1; attempt <= attempts; attempt++)); do
  base="$(git rev-parse HEAD)"
  echo "Attempt $attempt of $attempts: bumping on $branch at $base."

  if ! "$SCRIPT_DIR/bump.sh" "$release_type" "$tag_prefix" "$force_publish" "$regenerate_command"; then
    echo "::error::The version bump failed on attempt $attempt. Nothing was pushed, tagged on origin or published."
    exit 1
  fi

  version="$(jq -r '.version' lerna.json)"
  tag="${tag_prefix}${version}"

  if git push --atomic "$remote" "HEAD:refs/heads/$branch" "refs/tags/$tag"; then
    echo "Pushed the version commit and $tag to $remote/$branch."
    echo "VERSION=$version" >> "${GITHUB_OUTPUT:-/dev/null}"
    exit 0
  fi

  # The tag goes first: fetching tags must not trip over a local tag that was
  # never pushed.
  git tag -d "$tag" > /dev/null

  if ! git fetch --tags "$remote" "$branch"; then
    echo "::error::The push of $tag was rejected and $remote/$branch could not be fetched. Nothing was tagged on origin or published."
    exit 1
  fi
  remote_head="$(git rev-parse FETCH_HEAD)"

  if [ "$remote_head" == "$base" ]; then
    echo "::error::The push of $tag was rejected, but $remote/$branch has not moved from $base, so a retry cannot help. Nothing was tagged on origin or published."
    exit 1
  fi

  if [ "$attempt" -eq "$attempts" ]; then
    echo "::error::$branch moved again, from $base to $remote_head, during the last attempt."
    break
  fi

  echo "::warning::$branch moved from $base to $remote_head during the release. Discarding the local $tag and bumping again on the new $branch."
  git reset --hard "$remote_head"
done

echo "::error::$branch kept moving: the release push was rejected on all $attempts attempts. Nothing was tagged on origin or published. Re-run the release workflow once merges to $branch have settled."
exit 1
