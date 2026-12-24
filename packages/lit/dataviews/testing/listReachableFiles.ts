import path from "node:path";
import ts from "typescript";

/** Every module a file names: imported, passed on, or loaded as it runs. */
const listSpecifiers = (file: string): readonly string[] => {
  const source = ts.createSourceFile(
    file,
    ts.sys.readFile(file) ?? "",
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

/** A package as the walk reads it: its root, and how its names resolve. */
interface Package {
  readonly root: string;
  readonly options: ts.CompilerOptions;
}

/**
 * The package a file stands in: the folder of the nearest `tsconfig.json`,
 * and the options it gives, among them the paths its own name is read by.
 */
const readPackage = (entry: string): Package => {
  const config = ts.findConfigFile(path.dirname(entry), ts.sys.fileExists);
  if (config === undefined) {
    return { root: path.dirname(entry), options: {} };
  }
  const parsed = ts.getParsedCommandLineOfConfigFile(
    config,
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} },
  );
  return { root: path.dirname(config), options: parsed?.options ?? {} };
};

/**
 * The file of the package a specifier names, as the compiler resolves it:
 * with its extension or without, a folder by its index, or the package's own
 * name by its paths. What is no module, such as a stylesheet with its query
 * `?inline`, is the file beside the importer. Null where there is none in
 * the package.
 */
const resolve = (
  from: string,
  specifier: string,
  { root, options }: Package,
): string | null => {
  const [bare = specifier] = specifier.split("?");
  const beside = path.resolve(path.dirname(from), bare);
  const named =
    ts.resolveModuleName(bare, from, options, ts.sys).resolvedModule
      ?.resolvedFileName ??
    (bare.startsWith(".") && ts.sys.fileExists(beside) ? beside : undefined);
  if (named === undefined) {
    return null;
  }
  const inside = path.relative(root, path.resolve(named));
  return inside.startsWith("..") ||
    inside.split(path.sep).includes("node_modules")
    ? null
    : path.resolve(named);
};

/**
 * List every file of the package that one source file reaches by its
 * imports, followed through every TypeScript file: by a relative path, by a
 * folder, or by the package's own name. A module of another package is not
 * followed, and neither is a stylesheet, which imports nothing here.
 *
 * @note Impure: it reads the files from the file system.
 *
 * @param entry - The path of the file the walk starts from.
 * @returns The absolute paths reached, the entry's own first.
 */
export default function listReachableFiles(entry: string): readonly string[] {
  const home = readPackage(path.resolve(entry));
  const reached = new Set<string>([path.resolve(entry)]);
  // A set grows as it is walked: each file reached is walked in its turn.
  for (const file of reached) {
    if (!file.endsWith(".ts")) {
      continue;
    }
    for (const specifier of listSpecifiers(file)) {
      const target = resolve(file, specifier, home);
      if (target !== null) {
        reached.add(target);
      }
    }
  }
  return [...reached];
}
