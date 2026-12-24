import * as files from "node:fs";
import ts from "typescript";

/**
 * List the names one entry's barrel exports, sorted, a type as `type Name`.
 * A barrel that passes on a whole module lists `*`, which no approved list
 * holds.
 *
 * @note Impure: it reads the barrel from the file system.
 *
 * @param barrel - The path of the file an entry of `package.json` names.
 * @returns The names, as they are compared with an approved list.
 */
export default function listEntryExports(barrel: string): readonly string[] {
  const source = ts.createSourceFile(
    barrel,
    files.readFileSync(barrel, "utf8"),
    ts.ScriptTarget.Latest,
  );
  return source.statements
    .filter(ts.isExportDeclaration)
    .flatMap((statement) => {
      const clause = statement.exportClause;
      if (clause === undefined || !ts.isNamedExports(clause)) {
        return ["*"];
      }
      return clause.elements.map(({ isTypeOnly, name }) =>
        statement.isTypeOnly || isTypeOnly ? `type ${name.text}` : name.text,
      );
    })
    .sort();
}
