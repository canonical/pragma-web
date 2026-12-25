import * as files from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const parse = (file: string): ts.SourceFile =>
  ts.createSourceFile(
    file,
    files.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );

/** The words of a node's doc comment, on one line; none without one. */
const readDoc = (node: ts.Node): string =>
  ts
    .getJSDocCommentsAndTags(node)
    .filter(ts.isJSDoc)
    .map(({ comment }) => ts.getTextOfJSDocComment(comment) ?? "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

/** Every node of a file that a guard takes, wherever it stands. */
const findAll = <TNode extends ts.Node>(
  root: ts.Node,
  isWanted: (node: ts.Node) => node is TNode,
): readonly TNode[] => {
  const found: TNode[] = [];
  const visit = (node: ts.Node): void => {
    if (isWanted(node)) found.push(node);
    ts.forEachChild(node, visit);
  };
  visit(root);
  return found;
};

const isReactive = (member: ts.ClassElement): boolean =>
  ts.canHaveDecorators(member) &&
  (ts.getDecorators(member) ?? []).some(({ expression }) =>
    expression.getText().startsWith("property("),
  );

/** The doc comment of each reactive property of the file's class, by name. */
const readProperties = (file: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    findAll(parse(file), ts.isClassDeclaration)
      .flatMap(({ members }) => [...members])
      .filter(isReactive)
      .map((member) => [member.name?.getText() ?? "", readDoc(member)]),
  );

/** The doc comment of each property the file's types declare, by name. */
const readDeclared = (file: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    findAll(parse(file), ts.isPropertySignature).map((property) => [
      property.name.getText(),
      readDoc(property),
    ]),
  );

/** The host's own attributes the file's class follows, beside its properties'. */
const readObserved = (file: string): readonly string[] =>
  findAll(parse(file), ts.isGetAccessor)
    .filter(({ name }) => name.getText() === "observedAttributes")
    .flatMap((getter) => findAll(getter, ts.isStringLiteral))
    .map(({ text }) => text);

/** Each tag of one kind on a file's class, such as `@slot`, with its words. */
const readTagged = (file: string, tag: string): readonly string[] =>
  findAll(parse(file), ts.isClassDeclaration)
    .flatMap((declaration) => [...ts.getJSDocTags(declaration)])
    .filter(({ tagName }) => tagName.text === tag)
    .map(({ comment }) => ts.getTextOfJSDocComment(comment) ?? "");

/** The elements: the file each folder is named for. */
const ELEMENTS = files
  .globSync("src/lib/elements/*/index.ts")
  .map((barrel) => path.dirname(barrel))
  .map((folder) => path.join(folder, `${path.basename(folder)}.ts`));

/** Where properties are written, with the types they implement. */
const CLASSES = [
  ["src/lib/common/elements/PartElement.ts", "src/lib/types.ts"],
  ...ELEMENTS.map((file) => [file, path.join(path.dirname(file), "types.ts")]),
].map(([file = "", types = ""]) => ({
  name: path.basename(file, ".ts"),
  file,
  types,
}));

describe("every property has a description", () => {
  // The docs table reads the class, and an editor the type: each says what
  // the other says.
  it.each(CLASSES)("on $name, the same in its type", ({ file, types }) => {
    const properties = readProperties(file);
    const declared = readDeclared(types);
    for (const [name, words] of Object.entries(properties)) {
      expect(words, name).not.toBe("");
      expect(words, name).toBe(declared[name]);
    }
  });

  it("and so has every slot and part an element draws", () => {
    for (const file of ELEMENTS) {
      const text = files.readFileSync(file, "utf8");
      for (const [tag, drawn] of [
        ["slot", /<slot(?: name="([\w-]+)")?/g],
        ["csspart", /\bpart="([\w-]+)"/g],
      ] as const) {
        const described = readTagged(file, tag);
        for (const [, name = ""] of text.matchAll(drawn)) {
          expect(described, `${file} ${tag} ${name}`).toContainEqual(
            expect.stringMatching(new RegExp(`^${name} ?- \\S`)),
          );
        }
      }
    }
  });

  it("and so has every attribute of the host's own an element follows", () => {
    const followed = ELEMENTS.flatMap((file) =>
      readObserved(file).map((name) => ({ file, name })),
    );
    expect(followed).not.toEqual([]);
    for (const { file, name } of followed) {
      expect(readTagged(file, "attr"), `${file} ${name}`).toContainEqual(
        expect.stringMatching(new RegExp(`^\\{\\w+\\} ${name} - \\S`)),
      );
    }
  });
});
