import { describe, expect, it } from "vitest";
import { buildStoredView } from "../../../testing/index.js";
import { resolveMessages } from "../messages/index.js";
import type { ViewsState } from "../views/index.js";
import listViewActions from "./listViewActions.js";

const current = buildStoredView();
const listed: ViewsState = {
  listing: { status: "ready" },
  views: [current],
  unreadable: [],
  current: null,
  modified: false,
  command: null,
};

/** The buttons that do something, by their text. */
const listOffered = (state: Partial<ViewsState>, isRetryable = false) =>
  listViewActions({ ...listed, ...state }, resolveMessages(), isRetryable)
    .filter(({ disabled }) => !disabled)
    .map(({ label }) => label);

describe("listViewActions", () => {
  it("offers what the open view and the listing allow", () => {
    expect(listOffered({})).toEqual(["Save as…"]);
    expect(listOffered({ current })).toEqual([
      "Save as…",
      "Rename…",
      "Delete…",
    ]);
    expect(listOffered({ current, modified: true })).toEqual([
      "Save",
      "Revert",
      "Save as…",
      "Rename…",
      "Delete…",
    ]);
  });

  it("offers no name to be given while the views are not listed", () => {
    expect(
      listOffered(
        { current, listing: { status: "failed", reason: "blocked" } },
        true,
      ),
    ).toEqual(["Delete…", "Try again"]);
  });

  it("offers nothing while a command is in flight", () => {
    expect(
      listOffered({
        current,
        modified: true,
        command: { command: "open", status: "pending" },
      }),
    ).toEqual([]);
  });

  it("offers to overwrite or discard once a save met a view changed elsewhere", () => {
    const settle = (command: "save" | "rename") =>
      listOffered({
        current,
        modified: true,
        command: {
          command,
          status: "settled",
          outcome: { status: "conflict", view: current },
        },
      }).slice(0, 2);
    expect(settle("save")).toEqual(["Overwrite", "Discard changes"]);
    expect(settle("rename")).toEqual(["Save", "Revert"]);
    expect(
      listOffered({
        current,
        modified: true,
        command: {
          command: "save",
          status: "settled",
          outcome: { status: "failed", reason: "full" },
        },
      }).slice(0, 2),
    ).toEqual(["Save", "Revert"]);
  });

  it("says which buttons open a dialog", () => {
    expect(
      listViewActions(listed, resolveMessages(), true)
        .filter(({ opensDialog }) => opensDialog)
        .map(({ id }) => id),
    ).toEqual(["save-as", "rename", "remove"]);
  });
});
