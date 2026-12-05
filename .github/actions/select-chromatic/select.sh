#!/bin/bash

# Selects the Storybook packages a change affects, for the Chromatic matrix.
#
# A Storybook package is a workspace package whose package.json has a top-level
# "chromatic" key: { "secret": <token secret name>, "externals": [<paths>] }.
# Nx answers which projects a change affects and where each project lives:
#
#   nx show projects --affected --base=<base> --head=<head> --json
#   nx show project <name> --json   (root of each project)
#
# and the script keeps the projects whose <root>/package.json has the key. A
# project is affected when one of its own files changes or one of the projects
# it depends on does, as Nx's project graph records it.
#
# Everything it reads and decides is printed in the log. An empty selection is
# a valid answer (nothing to publish). It fails loudly instead when no package
# in the workspace has the key, which means the project graph could not be
# read, or when a key lacks "secret" or "externals".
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

# Prints { name, root, secret, externals } for a project whose package.json has
# a "chromatic" key, and nothing for any other project.
storybook() {
  local root
  root=$(bunx nx show project "$1" --json | jq -r '.root')
  jq -c --arg name "$1" --arg root "$root" \
    'select(has("chromatic")) | {name: $name, root: $root, secret: .chromatic.secret, externals: .chromatic.externals}' \
    "$root/package.json"
}
export -f storybook

# Every project's root, read four at a time: the universe of Storybook packages.
UNIVERSE=$(bunx nx show projects --json | jq -r '.[]' | xargs -P 4 -I {} bash -c 'storybook "$1"' _ {} | jq -s -c 'sort_by(.name)')
if [ "$(jq 'length' <<<"$UNIVERSE")" -eq 0 ]; then
  echo "No workspace package.json has a \"chromatic\" key: the project graph could not be read." >&2
  exit 1
fi
INVALID=$(jq -r '.[] | select((.secret | type) != "string" or (.externals | type) != "array") | .name' <<<"$UNIVERSE")
if [ -n "$INVALID" ]; then
  echo "A \"chromatic\" key lacks \"secret\" or \"externals\" in: $INVALID" >&2
  exit 1
fi
echo "Storybook packages (package.json \"chromatic\" key): $(jq -r 'map(.name) | join(" ")' <<<"$UNIVERSE")"

AFFECTED=$(bunx nx show projects --affected --base="$BASE" --head="$HEAD" --json)
echo "Projects affected between $BASE and $HEAD: $(jq -r 'if length == 0 then "none" else join(" ") end' <<<"$AFFECTED")"

PACKAGES=$(jq -c --argjson affected "$AFFECTED" 'map(select(.name as $name | $affected | index($name)))' <<<"$UNIVERSE")

echo "Selection:"
jq '.' <<<"$PACKAGES"

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "packages=$PACKAGES" >>"$GITHUB_OUTPUT"
fi
