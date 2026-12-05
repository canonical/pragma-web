#!/bin/bash
set -uo pipefail

# Reports whether a browser suite (a project tagged `playwright`) is affected
# between a base and HEAD, so the browser job skips starting Playwright's image
# when none is.
#
# The first Nx query of a job once silently resolved an empty set on a cold
# project graph while the test step, minutes later, still ran the browser
# suites (#901). So this script warms the graph with a query whose answer it
# discards, then asks, and fails open on anything suspect: running the image
# for nothing costs about a minute; skipping a needed run hides a failure.
#
# INPUTS:
# $1: base (required) - The base the affected projects are computed against.
# OUTPUTS:
# $GITHUB_OUTPUT: required=true or required=false.

base="${1:?base argument is required}"
output="${GITHUB_OUTPUT:-/dev/stdout}"

if ! bunx nx show projects > /dev/null; then
  echo "graph warm-up failed — failing open"; echo "required=true" >> "$output"; exit 0
fi
if ! AFFECTED=$(bunx nx show projects --affected --base="$base" --head=HEAD); then
  echo "affected query failed — failing open"; echo "required=true" >> "$output"; exit 0
fi
if ! UNIVERSE=$(bunx nx show projects --projects tag:playwright); then
  echo "tag query failed — failing open"; echo "required=true" >> "$output"; exit 0
fi
echo "affected: $(echo "$AFFECTED" | tr '\n' ' ')"
echo "tag:playwright universe: $(echo "$UNIVERSE" | tr '\n' ' ')"
if [ -z "$UNIVERSE" ]; then
  echo "tag universe resolved EMPTY while tagged projects exist in-tree — graph suspect, failing open"
  echo "required=true" >> "$output"
elif NEEDED=$(grep -Fxf <(echo "$UNIVERSE") <(echo "$AFFECTED")); [ -n "$NEEDED" ]; then
  echo "browser suites affected: $(echo "$NEEDED" | tr '\n' ' ')"
  echo "required=true" >> "$output"
else
  echo "no browser suite affected — skipping the browser suites"
  echo "required=false" >> "$output"
fi
