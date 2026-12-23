import { describe, expect, it } from "vitest";
import createQueryBarParts from "../../../testing/createQueryBarParts.js";
import listNotices from "./listNotices.js";
import type { OpenClause } from "./types.js";

describe("listNotices", () => {
  it("lists the edit's fault, then refusals, then conflicts", () => {
    const { scope, readDraft } = createQueryBarParts(
      "cores__gte=3&cores__lte=1&status=melted",
    );
    const open: OpenClause = {
      draft: readDraft(),
      part: "value",
      typed: "x",
      invalid: "not a number",
    };
    const notices = listNotices(scope, open, ({ kind }) => `/${kind}`);
    expect(notices).toMatchObject([
      { id: "invalid", severity: "error", mergeLabel: null },
      { id: "refused__status", severity: "error", mergeHref: null },
      {
        id: "cores__crossed-bounds",
        severity: "warning",
        mergeHref: "/editPredicates",
      },
    ]);
    expect(notices.at(0)?.text).toMatch(/not a number/i);
  });

  it("lists nothing where nothing is wrong", () => {
    const { scope } = createQueryBarParts("status=failed");
    expect(listNotices(scope, null, () => null)).toEqual([]);
  });
});
