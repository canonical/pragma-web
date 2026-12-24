import * as files from "node:fs";
import path from "node:path";
import ts from "typescript";

/** The script blocks of a Svelte file, the module's and the instance's. */
const SCRIPT = /<script\b[^>]*>([\s\S]*?)<\/script>/g;

/** What one file's text imports, as TypeScript reads it. */
const readScript = (file: string): string => {
  const text = files.readFileSync(file, "utf8");
  return file.endsWith(".svelte")
    ? Array.from(text.matchAll(SCRIPT), ([, script = ""]) => script).join("\n")
    : text;
};

/** Every module a script names: imported, passed on, or loaded as it runs. */
const listSpecifiers = (file: string): readonly string[] => {
  const source = ts.createSourceFile(
    file,
    readScript(file),
    ts.ScriptTarget.Latest,
  );
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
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
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
};

/**
 * The file a relative specifier names: itself, the TypeScript it was
 * compiled from, or, for a part that is declared and not drawn yet, its
 * declaration. Null where there is none of them.
 */
const resolve = (from: string, specifier: string): string | null => {
  const named = path.resolve(path.dirname(from), specifier);
  const candidates = [named, named.replace(/\.js$/, ".ts"), `${named}.d.ts`];
  return candidates.find((candidate) => files.existsSync(candidate)) ?? null;
};

/**
 * List every file of the package that one source file reaches by its
 * imports, followed through TypeScript files and the scripts of Svelte
 * files. A module of another package is not followed, and neither is a
 * stylesheet, which imports nothing here.
 *
 * @note Impure: it reads the files from the file system.
 *
 * @param entry - The path of the file the walk starts from.
 * @returns The absolute paths reached, the entry's own first.
 */
export default function listReachableFiles(entry: string): readonly string[] {
  const reached = new Set<string>([path.resolve(entry)]);
  for (const file of reached) {
    if (!/\.(ts|svelte)$/.test(file)) continue;
    for (const specifier of listSpecifiers(file)) {
      if (!specifier.startsWith(".")) continue;
      const target = resolve(file, specifier);
      if (target !== null) reached.add(target);
    }
  }
  return [...reached];
}
