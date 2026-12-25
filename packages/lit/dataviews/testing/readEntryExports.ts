import * as files from "node:fs";
import path from "node:path";
import listEntryExports from "./listEntryExports.js";

/**
 * The barrel an entry's declarations are built from: the manifest names what
 * a build writes, and the sources lie beside it, under the same path.
 */
const findBarrel = (types: string): string =>
  path.resolve(
    types.replace("./dist/types/", "./src/").replace(/\.d\.ts$/, ".ts"),
  );

/**
 * Read what the package's `package.json` offers, by entry: the names of the
 * barrel each entry names, as `listEntryExports` lists them.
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
      listEntryExports(findBarrel(types)),
    ]),
  );
}
