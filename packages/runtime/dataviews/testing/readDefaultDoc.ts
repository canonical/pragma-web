// Namespaces: a story loads this entry in a browser, where naming a member of a
// Node module in an import throws.
import * as paths from "node:path";
import listExports from "./listExports.js";
import readDeclarationDoc from "./readDeclarationDoc.js";

/**
 * Read the TSDoc block of the default export of the module `specifier`
 * names, resolved from the file at `from` among `sources` (path to text):
 * null when the module is not among them or exports no named default.
 */
export default function readDefaultDoc(
  sources: ReadonlyMap<string, string>,
  from: string,
  specifier: string,
): string | null {
  const base = paths.join(paths.dirname(from), specifier).replace(/\.js$/, "");
  const text = sources.get(`${base}.ts`) ?? sources.get(`${base}.tsx`) ?? "";
  const declared = listExports(text).find((record) => record.isDefault);
  return readDeclarationDoc(text, declared?.name ?? "");
}
