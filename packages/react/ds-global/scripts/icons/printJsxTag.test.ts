import { describe, expect, it } from "vitest";
import printJsxTag from "./printJsxTag.js";

const LONG = "M0 0".repeat(20);

describe("printJsxTag", () => {
  it("prints a tag that fits on one line", () => {
    expect(
      printJsxTag(
        { kind: "self", name: "path", attributes: ['d="M0 0"'] },
        "  ",
      ),
    ).toBe('  <path d="M0 0" />');
  });

  it("prints a closing tag", () => {
    expect(printJsxTag({ kind: "close", name: "g", attributes: [] }, "")).toBe(
      "</g>",
    );
  });

  it("keeps a single long attribute on the tag's line", () => {
    expect(
      printJsxTag(
        { kind: "self", name: "path", attributes: [`d="${LONG}"`] },
        "",
      ),
    ).toBe(`<path d="${LONG}" />`);
  });

  it("puts each attribute of a long tag on its own line", () => {
    expect(
      printJsxTag(
        { kind: "open", name: "g", attributes: [`d="${LONG}"`, 'fill="red"'] },
        "",
      ),
    ).toBe(`<g\n  d="${LONG}"\n  fill="red"\n>`);
  });

  it("breaks a style object too wide for its line", () => {
    const style =
      'style={{ clipRule: "evenodd", fill: "currentColor", fillRule: "evenodd" }}';
    expect(
      printJsxTag(
        { kind: "self", name: "path", attributes: [`d="${LONG}"`, style] },
        "          ",
      ),
    ).toBe(
      [
        "          <path",
        `            d="${LONG}"`,
        "            style={{",
        '              clipRule: "evenodd",',
        '              fill: "currentColor",',
        '              fillRule: "evenodd",',
        "            }}",
        "          />",
      ].join("\n"),
    );
  });
});
