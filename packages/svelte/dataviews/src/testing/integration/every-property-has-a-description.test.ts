import * as files from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { readEntryExports } from "../../../testing/index.js";

/** The words of a node's doc comment, on one line; none without one. */
const readDoc = (node: ts.Node): string =>
  ts
    .getJSDocCommentsAndTags(node)
    .filter(ts.isJSDoc)
    .map(({ comment }) => ts.getTextOfJSDocComment(comment) ?? "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

/** Whether a branch only refuses the property, which another one describes. */
const isRefusal = ({ type }: ts.PropertySignature): boolean =>
  type?.kind === ts.SyntaxKind.UndefinedKeyword ||
  type?.kind === ts.SyntaxKind.NeverKeyword;

/** A type of props, or of what a prop lists. */
const PROPS = /(?:Props|Option|Choice)$/;

/**
 * The properties of a file's props that no comment describes, or more than one,
 * as `Type.property`. Where several branches of a type declare a property, a
 * table and an editor run their words together: one branch says them for all.
 */
const listFaulty = (file: string, text: string): readonly string[] => {
  const said = new Map<string, readonly string[]>();
  const visit = (node: ts.Node, type: string): void => {
    if (ts.isPropertySignature(node) && PROPS.test(type) && !isRefusal(node)) {
      const name = `${type}.${node.name.getText()}`;
      const words = readDoc(node);
      said.set(name, [
        ...(said.get(name) ?? []),
        ...(words === "" ? [] : [words]),
      ]);
    }
    const inside = ts.isTypeAliasDeclaration(node) ? node.name.text : type;
    ts.forEachChild(node, (child) => visit(child, inside));
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true), "");
  return [...said]
    .filter(([, { length }]) => length !== 1)
    .map(([name]) => name);
};

/** The introduction a component's source carries, up to its first tag. */
const readIntroduction = (component: string): string =>
  /<!-- @component\n([\s\S]*?)\n(?=@|-->)/.exec(component)?.[1]?.trim() ?? "";

// Resolved from the package root, where the suite runs. The shared types, and
// those beside each part, each block and each prototype.
const TYPES = [
  "src/lib/types.ts",
  "src/lib/common/RendererSwitch/types.ts",
  ...files.globSync(
    "src/lib/{pattern,subcomponent,component,group}/*/types.ts",
  ),
];

const STORIES = files.globSync("src/**/*.stories.svelte");

describe("every property has one description", () => {
  it.each(TYPES)("in %s", (file) => {
    expect(listFaulty(file, files.readFileSync(file, "utf8"))).toEqual([]);
  });

  it("while one without words, or with two, is found in its type", () => {
    expect(
      listFaulty(
        "types.ts",
        `type OwnProps = {
           /** The name. */
           label: string;
           sizes: number[];
         };
         type FaultProps =
           | {
               /** At fault. */
               invalid: true;
             }
           | {
               invalid?: undefined;
               /** */
               reason: string;
               /** One word. */
               words: "one";
             }
           | {
               /** Another. */
               words: "another";
             };
         type Context = { scope: object };`,
      ),
    ).toEqual(["OwnProps.sizes", "FaultProps.reason", "FaultProps.words"]);
  });
});

describe("every component introduces itself", () => {
  /** The components the package's root exports, by name. */
  const components = (readEntryExports()["."] ?? []).filter((name) =>
    /^Data(?:Views|Table)/.test(name),
  );

  it("and ends with the line that imports it, where the root exports it", () => {
    expect(components).not.toHaveLength(0);
    for (const name of components) {
      const [file = ""] = files.globSync(`src/lib/**/${name}/${name}.svelte`);
      const words = readIntroduction(files.readFileSync(file, "utf8"));
      const line = `\`import { ${name} } from "@canonical/dataviews-svelte";\``;
      expect(words.endsWith(`\n\n${line}`), file).toBe(true);
    }
  });

  // The story tool shows a comment above the stories' own declaration in
  // place of the component's, which an editor shows too.
  it("and no story file puts another in its place", () => {
    expect(STORIES).not.toHaveLength(0);
    for (const file of STORIES) {
      expect(files.readFileSync(file, "utf8"), path.basename(file)).not.toMatch(
        /\*\/\s*const \{ Story \} = defineMeta\(/,
      );
    }
  });
});
