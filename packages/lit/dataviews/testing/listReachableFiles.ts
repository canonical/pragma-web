import * as files from "node:fs";
import path from "node:path";
import ts from "typescript";

/** Every module a file names: imported, passed on, or loaded as it runs. */
const listSpecifiers = (file: string): readonly string[] => {
  const source = ts.createSourceFile(
    file,
    files.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      // A type-only import and one for its effects alone are found here too.
      found.push(node.moduleSpecifier.text);
    }
    const [argument] = ts.isCallExpression(node) ? node.arguments : [];
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      argument !== undefined &&
      ts.isStringLiteral(argument)
    ) {
      found.push(argument.text);
    }
    if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument) &&
      ts.isStringLiteral(node.argument.literal)
    ) {
      found.push(node.argument.literal.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
};

/**
 * The file a relative specifier names, less any query such as `?inline`:
 * itself, or the TypeScript it was compiled from. Null where there is none.
 */
const resolve = (from: string, specifier: string): string | null => {
  const [bare = specifier] = specifier.split("?");
  const named = path.resolve(path.dirname(from), bare);
  const candidates = [named, named.replace(/\.js$/, ".ts")];
  return (
    candidates.find(
      (candidate) =>
        files.existsSync(candidate) && files.statSync(candidate).isFile(),
    ) ?? null
  );
};

/**
 * List every file of the package that one source file reaches by its
 * imports, followed through every TypeScript file. A module of another
 * package is not followed, and neither is a stylesheet, which imports
 * nothing here.
 *
 * @note Impure: it reads the files from the file system.
 *
 * @param entry - The path of the file the walk starts from.
 * @returns The absolute paths reached, the entry's own first.
 */
export default function listReachableFiles(entry: string): readonly string[] {
  const reached = new Set<string>([path.resolve(entry)]);
  // A set grows as it is walked: each file reached is walked in its turn.
  for (const file of reached) {
    if (!file.endsWith(".ts")) {
      continue;
    }
    for (const specifier of listSpecifiers(file)) {
      const target = specifier.startsWith(".")
        ? resolve(file, specifier)
        : null;
      if (target !== null) {
        reached.add(target);
      }
    }
  }
  return [...reached];
}
