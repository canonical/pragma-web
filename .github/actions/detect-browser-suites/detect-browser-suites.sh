#!/bin/bash
set -uo pipefail

# Reports, between a base and HEAD, whether a browser suite (a project tagged
# `playwright`) is affected and whether the keyboard walks (the `test:keyboard`
# task of the projects that have one) are needed, so the browser job skips
# starting Playwright's image when neither is.
#
# The walks are needed only when a file under one of the walked paths changed
# and a project with walks is affected. A change that reaches such a project
# through the dependency graph alone, or through a root file, does not start
# them: they build a Storybook and its dependencies and take minutes, and a
# pull request that touches none of what they walk should not pay for them.
#
# The first Nx query of a job once silently resolved an empty set on a cold
# project graph while the test step, minutes later, still ran the browser
# suites (#901). So this script warms the graph with a query whose answer it
# discards, then asks, and fails open on anything suspect: running the image
# for nothing costs about a minute; skipping a needed run hides a failure.
#
# INPUTS:
# $1: base (required) - The base the affected projects are computed against.
# $2: walked paths (required) - The git pathspecs, separated by whitespace,
#     under which a change calls for the keyboard walks.
# OUTPUTS:
# $GITHUB_OUTPUT: required=true or required=false, then keyboard-walks=true or
# keyboard-walks=false.

base="${1:?base argument is required}"
# Split into words without expanding the patterns against the working tree.
read -ra walked_paths <<< "$(echo "${2:-}" | tr '\n' ' ')"
# With no pathspec git would compare the whole tree, and any change would
# count as one under the walked paths.
: "${walked_paths[0]:?walked paths argument is required}"
output="${GITHUB_OUTPUT:-/dev/stdout}"

# Reports both answers as needed and ends the script.
# $1: reason - What made the answer suspect.
fail_open() {
  echo "$1 — failing open"
  echo "required=true" >> "$output"
  echo "keyboard-walks=true" >> "$output"
  exit 0
}

if ! bunx nx show projects > /dev/null; then
  fail_open "graph warm-up failed"
fi
if ! AFFECTED=$(bunx nx show projects --affected --base="$base" --head=HEAD); then
  fail_open "affected query failed"
fi
if ! UNIVERSE=$(bunx nx show projects --projects tag:playwright); then
  fail_open "tag query failed"
fi
if ! WALKED=$(bunx nx show projects --withTarget test:keyboard); then
  fail_open "keyboard walks query failed"
fi
# Three dots: the changes since the merge base, as Nx computes them.
if ! TOUCHED=$(git diff --name-only "$base...HEAD" -- "${walked_paths[@]}"); then
  fail_open "walked paths query failed"
fi
echo "affected: $(echo "$AFFECTED" | tr '\n' ' ')"
echo "tag:playwright universe: $(echo "$UNIVERSE" | tr '\n' ' ')"
echo "test:keyboard universe: $(echo "$WALKED" | tr '\n' ' ')"
if [ -z "$UNIVERSE" ]; then
  fail_open "tag universe resolved EMPTY while tagged projects exist in-tree — graph suspect"
fi
if NEEDED=$(grep -Fxf <(echo "$UNIVERSE") <(echo "$AFFECTED")); [ -n "$NEEDED" ]; then
  echo "browser suites affected: $(echo "$NEEDED" | tr '\n' ' ')"
  echo "required=true" >> "$output"
else
  echo "no browser suite affected — skipping the browser suites"
  echo "required=false" >> "$output"
fi
if [ -z "$TOUCHED" ]; then
  echo "no change under ${walked_paths[*]} — skipping the keyboard walks"
  echo "keyboard-walks=false" >> "$output"
elif NEEDED=$(grep -Fxf <(echo "$WALKED") <(echo "$AFFECTED")); [ -n "$NEEDED" ]; then
  echo "keyboard walks affected: $(echo "$NEEDED" | tr '\n' ' ')"
  echo "keyboard-walks=true" >> "$output"
else
  echo "no keyboard walk affected — skipping the keyboard walks"
  echo "keyboard-walks=false" >> "$output"
fi
