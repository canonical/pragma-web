import { describe, expect, it } from "vitest";
import {
  SERVER_BACKED_COLUMNS,
  SERVER_BACKED_COLUMNS_CODE,
  SERVER_BACKED_DECLARATIONS,
  SERVER_BACKED_PARTS,
  SERVER_BACKED_RENDER_CODE,
} from "./constants.js";

describe("the server-backed stories' constants", () => {
  it("writes the columns' source from the columns declared", () => {
    expect(SERVER_BACKED_COLUMNS.map(({ field }) => field)).toEqual(
      SERVER_BACKED_DECLARATIONS.map(({ field }) => field),
    );
    for (const { field } of SERVER_BACKED_DECLARATIONS) {
      expect(SERVER_BACKED_COLUMNS_CODE).toContain(
        `{ field: "${field}", sortable: true },`,
      );
    }
  });

  it("writes the composition's source from the names and sizes its parts take", () => {
    expect(SERVER_BACKED_RENDER_CODE).toContain(
      `label="${SERVER_BACKED_PARTS.searchLabel}"`,
    );
    expect(SERVER_BACKED_RENDER_CODE).toContain(
      `label="${SERVER_BACKED_PARTS.tableLabel}"`,
    );
    expect(SERVER_BACKED_RENDER_CODE).toContain(
      `.sizes=\${[${SERVER_BACKED_PARTS.sizes.join(", ")}]}`,
    );
  });
});
