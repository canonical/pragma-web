import * as files from "node:fs";
import path from "node:path";
import findEntrySource from "./findEntrySource.js";
import listEntryExports from "./listEntryExports.js";

/**
 * Read what the package's `package.json` offers, by entry: the names of the
 * source barrel each entry is built from, as `listEntryExports` lists them.
 *
 * @note Impure: it reads the manifest and the barrels, from the package root,
 * where the suite runs.
 *
 * @returns The names, by the entry's path in the manifest.
 */
export default function readEntryExports(): Readonly<
  Record<string, readonly string[]>
> {
  const manifest: {
    readonly exports: Readonly<Record<string, { readonly types: string }>>;
  } = JSON.parse(files.readFileSync(path.resolve("package.json"), "utf8"));
  return Object.fromEntries(
    Object.entries(manifest.exports).map(([entry, { types }]) => [
      entry,
      listEntryExports(path.resolve(findEntrySource(types))),
    ]),
  );
}
