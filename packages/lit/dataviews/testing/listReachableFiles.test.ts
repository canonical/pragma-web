import * as files from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import listReachableFiles from "./listReachableFiles.js";

const roots: string[] = [];

/** Write a package of its own, with a `tsconfig.json`, and return its root. */
const writePackage = (sources: Readonly<Record<string, string>>): string => {
  const root = files.realpathSync(
    files.mkdtempSync(path.join(os.tmpdir(), "reachable-")),
  );
  roots.push(root);
  const all = {
    "tsconfig.json": JSON.stringify({
      compilerOptions: {
        module: "esnext",
        moduleResolution: "bundler",
        paths: { "@scope/name/*": ["./src/parts/*/index.ts"] },
      },
    }),
    ...sources,
  };
  for (const [name, text] of Object.entries(all)) {
    files.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    files.writeFileSync(path.join(root, name), text);
  }
  return root;
};

afterEach(() => {
  for (const root of roots.splice(0)) {
    files.rmSync(root, { recursive: true });
  }
});

describe("listReachableFiles", () => {
  it("follows a file named with its extension, a folder, the package's own name, a sheet and a type, and no other package", () => {
    const root = writePackage({
      "src/index.ts": [
        'export { default } from "./named.js";',
        'import "./folder";',
        'import "@scope/name/Part";',
        'import "lit";',
      ].join("\n"),
      "src/named.ts":
        'import sheet from "./sheet.css?inline"; export default sheet;',
      "src/sheet.css": "",
      "src/folder/index.ts": 'export type Late = import("../late.js").Late;',
      "src/late.ts": "export type Late = string;",
      "src/parts/Part/index.ts":
        'export const load = () => import("./lazy.js");',
      "src/parts/Part/lazy.ts": "export {};",
      "src/alone.ts": "export {};",
    });

    expect(
      listReachableFiles(path.join(root, "src/index.ts"))
        .map((file) => path.relative(root, file))
        .sort(),
    ).toEqual([
      "src/folder/index.ts",
      "src/index.ts",
      "src/late.ts",
      "src/named.ts",
      "src/parts/Part/index.ts",
      "src/parts/Part/lazy.ts",
      "src/sheet.css",
    ]);
  });
});
