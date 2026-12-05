#!/bin/bash

# Selects the Storybook packages a change affects, for the Chromatic matrix.
#
# A Storybook package is a project tagged "chromatic" that declares
# metadata.chromatic { secret, externals } in its Nx project configuration.
# The script asks Nx two questions and nothing else:
#
#   nx show projects --affected --base=<base> --head=<head> --projects tag:chromatic --json
#   nx show project <name> --json   (root and metadata.chromatic of each)
#
# and prints the answer before writing it. Nx's project graph decides what is
# affected: a change to a package's own files, or to any package it depends on,
# selects it. An empty selection is a valid answer (nothing to publish); an
# empty set of tagged projects is not, since that means the graph could not be
# read, so the script fails rather than skip every Storybook silently.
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

UNIVERSE=$(bunx nx show projects --projects tag:chromatic --json)
if [ "$(jq 'length' <<<"$UNIVERSE")" -eq 0 ]; then
  echo "No project is tagged chromatic: the project graph could not be read." >&2
  exit 1
fi
echo "Storybook packages (tag:chromatic): $(jq -r 'join(" ")' <<<"$UNIVERSE")"

AFFECTED=$(bunx nx show projects --affected --base="$BASE" --head="$HEAD" --projects tag:chromatic --json)
echo "Affected between $BASE and $HEAD: $(jq -r 'if length == 0 then "none" else join(" ") end' <<<"$AFFECTED")"

PACKAGES="[]"
for NAME in $(jq -r '.[]' <<<"$AFFECTED"); do
  PACKAGE=$(bunx nx show project "$NAME" --json | jq -c '{
    name,
    root,
    secret: .metadata.chromatic.secret,
    externals: .metadata.chromatic.externals
  }')
  if ! jq -e '(.secret | type) == "string" and (.externals | type) == "array"' <<<"$PACKAGE" >/dev/null; then
    echo "$NAME is tagged chromatic but lacks metadata.chromatic { secret, externals }." >&2
    exit 1
  fi
  PACKAGES=$(jq -c --argjson package "$PACKAGE" '. + [$package]' <<<"$PACKAGES")
done

echo "Selection:"
jq '.' <<<"$PACKAGES"

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "packages=$PACKAGES" >>"$GITHUB_OUTPUT"
fi
