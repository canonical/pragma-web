/**
 * Regression: row groups take their tracks' minimums, never their cells'
 * content.
 *
 * Before the fix, the row groups took `min-inline-size: max-content`, which
 * sized every cell of every row on each layout and, before the column
 * solver had measured the container, let flexible tracks grow to their
 * longest unbroken value, so the table painted too wide first.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

// The comments are dropped, so prose about the fix is not taken for a rule.
const sheet = readFileSync(
  createRequire(import.meta.url).resolve(
    "@canonical/styles-dataviews/pattern/DataViews/common/renderers/DataTable/styles.css",
  ),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "");

describe("regression 0003 — row groups sized by their content", () => {
  it("sizes a row group by min-content and writes max-content nowhere", () => {
    const rule = sheet.match(
      /\.ds\.data-table > \.table > \.header,\s*\.ds\.data-table-body\s*\{[^}]*\}/,
    );
    expect(rule?.at(0)).toMatch(/min-inline-size:\s*min-content;/);
    expect(sheet).not.toMatch(/max-content/);
  });
});
