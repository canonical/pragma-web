import { describe, expect, it } from "vitest";
import { resolveMessages } from "../messages/index.js";
import type { ViewsState } from "../views/index.js";
import listViewNotices from "./listViewNotices.js";

const messages = resolveMessages();

const list = (
  { listing, unreadable = [] }: Partial<ViewsState>,
  reason: string | null = null,
) =>
  listViewNotices(
    {
      listing: listing ?? { status: "ready" },
      views: [],
      unreadable,
      current: null,
      modified: false,
      command: null,
    },
    reason,
    messages,
  );

describe("listViewNotices", () => {
  it("says nothing once the views are listed", () => {
    expect(list({})).toEqual([]);
  });

  it("says that the views are being read, or why they cannot be", () => {
    expect(list({ listing: { status: "pending" } })).toEqual([
      "Loading saved views…",
    ]);
    expect(list({ listing: { status: "failed", reason: "blocked" } })).toEqual([
      "Saved views are unavailable: blocked.",
    ]);
  });

  it("counts what cannot be read, and says why the arrangement is not saved", () => {
    expect(
      list({ unreadable: [{ id: "old", reason: "version 2" }] }, "full"),
    ).toEqual([
      "1 saved view cannot be read.",
      "The arrangement is not being saved: full.",
    ]);
  });
});
