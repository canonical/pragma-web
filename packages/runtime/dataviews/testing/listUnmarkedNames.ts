// Namespaces: a story loads this entry in a browser, where naming a member of a
// Node module in an import throws.
import * as files from "node:fs";
import * as paths from "node:path";
import listExports from "./listExports.js";
import listReexportAliases from "./listReexportAliases.js";
import readDeclarationDoc from "./readDeclarationDoc.js";
import readDefaultDoc from "./readDefaultDoc.js";
import readFileRole from "./readFileRole.js";

/** Every source file's text under one folder, depth first, by its path. */
function readSources(folder: string): [string, string][] {
  return files.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = paths.join(folder, entry.name);
    if (entry.isDirectory()) {
      return readSources(path);
    }
    return readFileRole(entry.name) === "source" ||
      readFileRole(entry.name) === "barrel"
      ? [[path, files.readFileSync(path, "utf8")] as [string, string]]
      : [];
  });
}

/**
 * The TSDoc blocks of a name's declarations: its own, or, for a name a
 * barrel re-exports under an alias, those of the declaration the alias
 * names — the default export of its file, or the name before `as`.
 */
function readDocs(
  sources: ReadonlyMap<string, string>,
  name: string,
): string[] {
  const own = [...sources.values()].flatMap((source) => {
    const doc = readDeclarationDoc(source, name);
    return doc === null ? [] : [doc];
  });
  if (own.length > 0) {
    return own;
  }
  return [...sources].flatMap(([path, source]) =>
    listReexportAliases(source)
      .filter(({ local, exported }) => exported === name && local !== name)
      .flatMap(({ local, specifier }) => {
        if (local !== "default") {
          return readDocs(sources, local);
        }
        const doc = readDefaultDoc(sources, path, specifier);
        return doc === null ? [] : [doc];
      }),
  );
}

/**
 * List the names a barrel exports by name whose declaration under `folders`
 * carries no `@experimental` tag, or that no file there declares, sorted. A name
 * re-exported under an alias is judged by the declaration the alias names.
 *
 * @note Impure by design: it reads the file system under `folders`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function listUnmarkedNames(
  barrel: string,
  ...folders: readonly string[]
): readonly string[] {
  const sources = new Map(folders.flatMap((folder) => readSources(folder)));
  const names = listExports(files.readFileSync(barrel, "utf8")).flatMap(
    (record) =>
      record.name === null || record.name === "*" ? [] : [record.name],
  );
  return [...new Set(names)]
    .filter((name) => {
      const docs = readDocs(sources, name);
      return (
        docs.length === 0 || docs.some((doc) => !doc.includes("@experimental"))
      );
    })
    .sort();
}
