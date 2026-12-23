import { describe, expect, it } from "vitest";
import { buildRowModel, readId } from "../../../testing/index.js";
import { listDisplayEntries } from "../display/index.js";
import listReplaced from "./listReplaced.js";

const kept = { id: "kept" };

const build = (rows: readonly { readonly id: string }[]) =>
  buildRowModel({ rows, identify: readId });

describe("listReplaced", () => {
  it("lists the entries whose record is another under the same id", () => {
    const entries = listDisplayEntries({
      rowIds: ["kept", "changed", "new"],
      status: { status: "stale", reason: "offline" },
    });
    expect(
      listReplaced(
        entries,
        build([kept, { id: "changed" }, { id: "gone" }]),
        build([kept, { id: "changed" }, { id: "new" }]),
      ),
    ).toEqual(["record:changed"]);
  });
});
