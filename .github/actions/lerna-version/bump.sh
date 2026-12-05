#!/bin/bash

# Makes one release bump on the current HEAD: versions and changelogs, sibling
# range repair, lockfile, formatting, regenerated release data, a final range
# check, then the version commit and its tag. Pushes nothing: release.sh owns
# the push and the retry.
# INPUTS:
# $1: release_type (required) - "stable" or a pre-release identifier.
# $2: tag_prefix (optional, default "v") - Prefix of the release git tag.
# $3: force_publish (optional, default "false") - "true" bumps every package.
# $4: regenerate_command (required) - Regenerates the repository's release data.
#     Run in bash from the repository root, with the new version in
#     RELEASE_VERSION.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

release_type="${1:?release_type argument is required}"
tag_prefix="${2:-v}"
force_publish="${3:-false}"
regenerate_command="${4:?regenerate_command argument is required}"

step() {
  echo "::endgroup::"
  echo "::group::$1"
}

echo "::group::Version packages and generate changelogs"
# version.sh reports VERSION to the job; withhold it here, because release.sh
# reports VERSION only once the tag is on origin.
GITHUB_OUTPUT=/dev/null "$SCRIPT_DIR/version.sh" "$release_type" "$tag_prefix" "$force_publish"
version="$(jq -r '.version' lerna.json)"

# `lerna version` rewrites sibling ranges in dependencies, devDependencies
# and optionalDependencies — but NOT peerDependencies. For a 0.x line every
# bump is breaking under caret semantics, so a package that peer-depends on
# a sibling is left declaring a range its sibling has just outgrown, and
# `check:ranges` below stops the release. That is not hypothetical: it is
# how v0.35.0 shipped a broken main, and how v0.36.0 was blocked.
#
# This runs the SAME script as the verification step, in `--fix` mode, so
# the repair and the guard can never disagree about what a satisfiable
# range is. It runs BEFORE the lockfile update so `bun install` resolves
# against the corrected ranges. Anything it cannot repair — an unparseable
# range states an intent no rule can infer — survives to fail the guard.
step "Repair sibling ranges lerna does not rewrite"
bun run check:ranges --fix

# `lerna version` updates package numbers, so we must update the root lockfile.
# This can be removed once https://github.com/lerna/lerna/issues/4234 is closed.
#
# Twice, because one install does not settle bun.lock after a bump: when
# workspace versions and sibling ranges change in the same edit, Bun
# records the new versions on the first install and the new ranges only
# on the second. With one install, the publish job's `git diff
# --exit-code bun.lock` check rewrites the lockfile at the tag and fails.
# Still true of Bun 1.4.2; the upstream fix is proposed in
# https://github.com/oven-sh/bun/pull/41931. Drop the second install once
# the pinned Bun includes it.
step "Update lockfile"
bun install --ignore-scripts
bun install --ignore-scripts

# Lerna may introduce slight formatting changes to the package.json files.
# This can be removed once https://github.com/lerna/lerna/issues/4117 is closed.
step "Apply formatting fixes"
bun run check:fix

# The repository's own release data, regenerated for the new version so the
# tagged commit carries it. The command is the caller's regenerate-command
# input, written in its own tag.yml: the one step of this action that differs
# between repositories.
step "Regenerate release data"
echo "$regenerate_command"
RELEASE_VERSION="$version" bash -euo pipefail -c "$regenerate_command"

# LAST GATE BEFORE THE BUMP BECOMES PERMANENT. Everything above has
# rewritten versions and ranges in the working tree; nothing has been
# committed, tagged, pushed or published yet. This is the only moment at
# which a bad bump can still be stopped for free.
#
# The v0.35.0 bump (5198c5399) moved every package to 0.35.0 and rewrote
# sibling ranges in `dependencies` and `devDependencies` but not in
# `peerDependencies`, leaving `^0.34.0` ranges that 0.35.0 cannot satisfy
# — for a 0.x version the caret pins the MINOR. Bun then stopped linking
# those workspace siblings and silently substituted published copies, and
# main was red from the moment the bump landed.
#
# The `check` and `test` jobs in tag.yml cannot catch this: they run
# BEFORE this action, on the pre-bump tree, where every range is still
# correct. Nor can pr.yml — this commit is pushed straight to main by
# release.sh and never sees a pull request.
step "Verify the bump left every workspace sibling range satisfiable"
bun run check:ranges

step "Commit and tag ${tag_prefix}${version}"
"$SCRIPT_DIR/git-commit.sh" "${tag_prefix}${version}"
echo "::endgroup::"
