#!/bin/bash

# Selects the Storybook packages a change affects, for the Chromatic matrix.
#
# A Storybook package is a workspace package whose package.json has a top-level
# "chromatic" key: { "secret": <token secret name>, "externals": [<paths>] }.
# Nx answers which projects a change affects and where each of them lives:
#
#   nx show projects --affected --base=<base> --head=<head> --json
#   nx show project <name> --json   (root of each affected project)
#
# and the script keeps the affected projects whose <root>/package.json has the
# key. A project is affected when one of its own files changes or one of the
# projects it depends on does, as Nx's project graph records it.
#
# Everything it reads and decides is printed in the log. An empty selection is
# a valid answer (nothing to publish). It fails loudly instead when no
# package.json in the repository has the key, or when a key lacks "secret" or
# "externals".
#
# INPUTS:
# $1: base (required) - Commit the change is compared against.
# $2: head (required) - Commit of the change.
# OUTPUTS:
# $GITHUB_OUTPUT: packages, a JSON array of { name, root, secret, externals }.
#   Without GITHUB_OUTPUT (a local run), the array is printed only.

set -euo pipefail

BASE="${1:?base is required}"
HEAD="${2:?head is required}"

# The Storybook packages in the repository, found by their key, so that a
# selection is never empty because the key went missing.
DECLARED=$(git grep -l '"chromatic"' -- '*/package.json' | xargs -r jq -r 'select(.chromatic | type == "object") | input_filename')
if [ -z "$DECLARED" ]; then
  echo "No package.json in the repository has a \"chromatic\" key." >&2
  exit 1
fi
INVALID=$(xargs jq -r 'select((.chromatic.secret | type) != "string" or (.chromatic.externals | type) != "array") | input_filename' <<<"$DECLARED")
if [ -n "$INVALID" ]; then
  echo "A \"chromatic\" key lacks \"secret\" or \"externals\" in: $INVALID" >&2
  exit 1
fi
echo "Storybook packages (package.json \"chromatic\" key): $(tr '\n' ' ' <<<"$DECLARED")"

AFFECTED=$(bunx nx show projects --affected --base="$BASE" --head="$HEAD" --json)
echo "Projects affected between $BASE and $HEAD: $(jq -r 'if length == 0 then "none" else join(" ") end' <<<"$AFFECTED")"

PACKAGES="[]"
for NAME in $(jq -r '.[]' <<<"$AFFECTED"); do
  ROOT=$(bunx nx show project "$NAME" --json | jq -r '.root')
  PACKAGES=$(jq -c --argjson packages "$PACKAGES" --arg name "$NAME" --arg root "$ROOT" \
    'if has("chromatic") then $packages + [{name: $name, root: $root, secret: .chromatic.secret, externals: .chromatic.externals}] else $packages end' \
    "$ROOT/package.json")
done

echo "Selection:"
jq '.' <<<"$PACKAGES"

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "packages=$PACKAGES" >>"$GITHUB_OUTPUT"
fi
