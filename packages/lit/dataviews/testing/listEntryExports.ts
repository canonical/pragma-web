import * as files from "node:fs";
import ts from "typescript";

/** The names a declaration binds: one, or each of a destructured pattern. */
const listBoundNames = (name: ts.BindingName): readonly string[] =>
  ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((element) =>
        ts.isBindingElement(element) ? listBoundNames(element.name) : [],
      );

/** The names a statement declares, whether or not it exports them. */
const listDeclaredNames = (statement: ts.Statement): readonly string[] => {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.flatMap(({ name }) =>
      listBoundNames(name),
    );
  }
  if (
    ts.isFunctionDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isEnumDeclaration(statement) ||
    ts.isModuleDeclaration(statement) ||
    ts.isImportEqualsDeclaration(statement)
  ) {
    return [statement.name?.text ?? "*"];
  }
  if (
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement)
  ) {
    return [`type ${statement.name.text}`];
  }
  return ["*"];
};

/** The names one statement of a barrel exports: none where it exports nothing. */
const listExportedNames = (statement: ts.Statement): readonly string[] => {
  if (ts.isExportAssignment(statement)) {
    return [statement.isExportEquals === true ? "export =" : "default"];
  }
  if (ts.isExportDeclaration(statement)) {
    const clause = statement.exportClause;
    if (clause === undefined || !ts.isNamedExports(clause)) {
      return ["*"];
    }
    return clause.elements.map(({ isTypeOnly, name }) =>
      statement.isTypeOnly || isTypeOnly ? `type ${name.text}` : name.text,
    );
  }
  const modifiers = ts.canHaveModifiers(statement)
    ? (ts.getModifiers(statement) ?? []).map(({ kind }) => kind)
    : [];
  if (!modifiers.includes(ts.SyntaxKind.ExportKeyword)) {
    return [];
  }
  return modifiers.includes(ts.SyntaxKind.DefaultKeyword)
    ? ["default"]
    : listDeclaredNames(statement);
};

/**
 * List the names one entry's barrel exports, sorted, a type as `type Name`:
 * those it passes on and those it declares itself. An export whose names are
 * not in the barrel to read, such as a whole module passed on, is listed as
 * `*`, which no approved list holds.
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
  return source.statements.flatMap(listExportedNames).sort();
}
