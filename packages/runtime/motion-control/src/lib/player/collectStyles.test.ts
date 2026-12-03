import { describe, expect, it } from "vitest";
import collectStyles from "./collectStyles.js";

const sheet = (...rules: string[]) => ({
  cssRules: rules.map((cssText) => ({ cssText })),
});
const sealed = {
  get cssRules(): never {
    throw new Error("not readable from this page");
  },
};
const page = (...styleSheets: unknown[]): Document =>
  ({ styleSheets }) as unknown as Document;

describe("collectStyles", () => {
  it("gathers every rule of every stylesheet, in order", () => {
    expect(
      collectStyles(
        page(
          sheet("a { color: red; }", "b { top: 0; }"),
          sheet("c { left: 0; }"),
        ),
      ),
    ).toEqual(["a { color: red; }", "b { top: 0; }", "c { left: 0; }"]);
  });
  it("passes over a stylesheet whose rules cannot be read, and keeps the others", () => {
    expect(
      collectStyles(
        page(sheet("a { color: red; }"), sealed, sheet("c { left: 0; }")),
      ),
    ).toEqual(["a { color: red; }", "c { left: 0; }"]);
  });
  it("is empty for a document with no styles", () => {
    expect(collectStyles(page())).toEqual([]);
  });
});
