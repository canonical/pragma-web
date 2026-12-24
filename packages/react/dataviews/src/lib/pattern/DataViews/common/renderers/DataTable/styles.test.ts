import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** The scoped table's own source, where its stylesheet is asked for. */
const source = readFileSync(
  path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "ScopedDataTable.tsx",
  ),
  "utf8",
);

describe("ScopedDataTable stylesheet", () => {
  it("asks for the table's stylesheet itself, so the table is styled", () => {
    // No module above it imports the sheet: dropping this import would leave
    // every table unstyled, which no rendering test would notice, since
    // jsdom loads no stylesheets.
    expect(source).toContain(
      'import "@canonical/styles-dataviews/pattern/DataViews/common/renderers/DataTable/styles.css";',
    );
  });
});
