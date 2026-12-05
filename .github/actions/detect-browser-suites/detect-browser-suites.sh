#!/bin/bash
set -uo pipefail

# Reports whether a browser suite (a project tagged `playwright`) is affected
# between a base and HEAD, so the browser install runs only when needed.
#
# Run AFTER setup-env has run Nx (the build), so the project graph is warm: the
# same conditions under which the test step selects its projects. The old gate
# ran the same query as a job's FIRST Nx invocation, where it silently resolved
# an empty set while the tests still ran the browser suites (#901). It fails
# open on anything suspect: an unneeded install costs ~60-90s; a skipped needed
# install costs the whole run.
#
# INPUTS:
# $1: base (required) - The base the affected projects are computed against.
# OUTPUTS:
# $GITHUB_OUTPUT: required=true or required=false.

base="${1:?base argument is required}"
output="${GITHUB_OUTPUT:-/dev/stdout}"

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
  echo "no browser suite affected — skipping browser install"
  echo "required=false" >> "$output"
fi
