import ts from "typescript";

/** The object an expression writes, past the type it is checked against. */
const readObject = (
  expression: ts.Expression | undefined,
): ts.ObjectLiteralExpression | undefined => {
  if (expression === undefined || ts.isObjectLiteralExpression(expression)) {
    return expression;
  }
  return ts.isSatisfiesExpression(expression) ||
    ts.isAsExpression(expression) ||
    ts.isParenthesizedExpression(expression)
    ? readObject(expression.expression)
    : undefined;
};

/** The names an object states, each as it is written. */
const readNames = (
  object: ts.ObjectLiteralExpression,
  what: string,
): readonly string[] =>
  object.properties.map(({ name }) => {
    if (
      name === undefined ||
      !(ts.isIdentifier(name) || ts.isStringLiteral(name))
    ) {
      throw new Error(`${what} takes in names from somewhere else`);
    }
    return name.text;
  });

/** The names an expression states, which must be an object. */
const readStated = (
  expression: ts.Expression | undefined,
  what: string,
): readonly string[] => {
  const object = readObject(expression);
  if (object === undefined) {
    throw new Error(`${what} is not written as an object`);
  }
  return readNames(object, what);
};

/** The names of the args a meta or a story declares: a function has none. */
const readArgs = (
  declared: ts.Expression | undefined,
  what: string,
): readonly string[] => {
  if (
    (declared !== undefined && ts.isArrowFunction(declared)) ||
    !readStated(declared, what).includes("args")
  ) {
    return [];
  }
  const args = readObject(declared)?.properties.find(
    ({ name }) => name !== undefined && "text" in name && name.text === "args",
  );
  return readStated(
    args !== undefined && ts.isPropertyAssignment(args)
      ? args.initializer
      : undefined,
    `the args of ${what}`,
  );
};

/** What a file gives a story once it is declared: `Story.args = …`. */
const readAssigned = (
  statement: ts.Statement,
): readonly (readonly [string, ts.Expression])[] => {
  if (
    !ts.isExpressionStatement(statement) ||
    !ts.isBinaryExpression(statement.expression)
  ) {
    return [];
  }
  const { left, right } = statement.expression;
  return ts.isPropertyAccessExpression(left) &&
    ts.isIdentifier(left.expression) &&
    left.name.text === "args"
    ? [[left.expression.text, right]]
    : [];
};

/**
 * Read the names of the args each story of a file starts with, its meta's
 * and its own, from the file's text: the file is not run. Args must be
 * written as plain objects, in the story or given to it after. Pure.
 *
 * @param source - The story file's text, TypeScript with or without JSX.
 * @param exportNames - The exports that write its stories.
 * @returns The names for each export, sorted.
 * @throws When the args of the meta or of a story cannot be read this way.
 */
export default function readArgNames(
  source: string,
  exportNames: readonly string[],
): Readonly<Record<string, readonly string[]>> {
  const { statements } = ts.createSourceFile(
    "story.tsx",
    source,
    ts.ScriptTarget.Latest,
  );
  const declared = new Map(
    statements
      .filter(ts.isVariableStatement)
      .flatMap(({ declarationList }) => [...declarationList.declarations])
      .flatMap(({ name, initializer }) =>
        ts.isIdentifier(name) ? [[name.text, initializer] as const] : [],
      ),
  );
  const assigned = new Map(statements.flatMap(readAssigned));
  const shared = readArgs(declared.get("meta"), "the meta");
  return Object.fromEntries(
    exportNames.map((name) => [
      name,
      [
        ...new Set([
          ...shared,
          ...(assigned.has(name)
            ? readStated(assigned.get(name), `the args of the story "${name}"`)
            : readArgs(declared.get(name), `the story "${name}"`)),
        ]),
      ].sort(),
    ]),
  );
}
