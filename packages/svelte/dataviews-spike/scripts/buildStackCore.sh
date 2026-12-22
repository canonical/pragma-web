#!/usr/bin/env bash
# Build the core as pragma-web#1800 leaves it into .stack/, which is ignored:
# the API declarations are checked against it, since main lacks the store,
# the labels and the named parts. Needs the pull request's commit:
#   git fetch origin pull/1800/head
set -euo pipefail
commit=027448f52e59ebfaf440024b6cdcbf02030c95b5
package=$(cd "$(dirname "$0")/.." && pwd)
root=$(git -C "$package" rev-parse --show-toplevel)
core=packages/runtime/dataviews
out="$package/.stack"
rm -rf "$out"
mkdir -p "$out"
git -C "$root" archive "$commit" "$core/src" "$core/package.json" |
  tar x -C "$out" --strip-components=3
find "$out/src" -name '*.test.ts' -delete
# What DVB10 adds, as its author prototyped it.
patch --quiet --directory "$out" --strip 4 < "$package/core-proposal/core.patch"
# The first page is drawn as the provider is built, where the source holds it.
patch --quiet --directory "$out" --strip 4 < "$package/core-proposal/first-page.patch"
cp "$package/core-proposal/createLoadedSource.ts" "$out/src/lib/source/"
cat >> "$out/src/lib/index.ts" <<'EXPORTS'
export type { LoadedAnswer, LoadedSource } from "./source/createLoadedSource.js";
export { default as createLoadedSource } from "./source/createLoadedSource.js";
export { spellQueryKey } from "./query/index.js";
EXPORTS
# React's component sheets, which Svelte is to share.
git -C "$root" archive "$commit" packages/react/dataviews/src packages/react/dataviews/package.json |
  tar x -C "$out" --one-top-level=react --strip-components=3
ln -s "$root/packages/react/dataviews/node_modules" "$out/react/node_modules"
ln -s "$root/$core/node_modules" "$out/node_modules"
"$package/node_modules/.bin/tsc" "$out/src/index.ts" "$out/src/lib/bindings/index.ts" \
  "$out/src/lib/virtualization/index.ts" \
  --ignoreConfig --outDir "$out/dist" --rootDir "$out/src" --declaration \
  --target es2024 --module nodenext --strict --exactOptionalPropertyTypes \
  --skipLibCheck --lib es2024,dom,dom.iterable
