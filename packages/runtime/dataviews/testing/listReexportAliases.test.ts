import { describe, expect, it } from "vitest";
import listReexportAliases from "./listReexportAliases.js";

describe("listReexportAliases", () => {
  it("lists each aliased name of each re-export list, with its module", () => {
    expect(
      listReexportAliases(
        [
          'export { default as Root, readA, type Shape as Form } from "./a.js";',
          "export type { B as C } from './b.js';",
          'export { readD } from "./d.js";',
          "export const local = 1;",
        ].join("\n"),
      ),
    ).toEqual([
      { local: "default", exported: "Root", specifier: "./a.js" },
      { local: "Shape", exported: "Form", specifier: "./a.js" },
      { local: "B", exported: "C", specifier: "./b.js" },
    ]);
  });

  it("lists nothing for a source with no re-export list", () => {
    expect(listReexportAliases("export default function a() {}")).toEqual([]);
  });
});
