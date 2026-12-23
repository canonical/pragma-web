import { describe, expect, it } from "vitest";
import { buildStoredView } from "../../../testing/index.js";
import { resolveMessages } from "../messages/index.js";
import describeViewStatus from "./describeViewStatus.js";
import type { ViewCommand, ViewSettledOutcome } from "./types.js";

const messages = resolveMessages();
const view = buildStoredView({ name: "Mine" });

const describeOutcome = (
  command: ViewCommand,
  outcome: ViewSettledOutcome,
  modified = false,
): string =>
  describeViewStatus(
    { command, status: "settled", outcome },
    modified,
    messages,
  );

describe("describeViewStatus", () => {
  it("says nothing before any command, then what is in flight", () => {
    expect(describeViewStatus(null, false, messages)).toBe("");
    expect(
      describeViewStatus(
        { command: "save", status: "pending" },
        false,
        messages,
      ),
    ).toBe(messages.viewPending("save"));
  });

  it.each<[ViewCommand, ViewSettledOutcome, string]>([
    ["open", { status: "opened", view }, messages.viewOpened("Mine")],
    ["save", { status: "saved", view }, messages.viewSaved("Mine")],
    ["rename", { status: "saved", view }, messages.viewRenamed("Mine")],
    ["remove", { status: "removed" }, messages.viewDeleted],
    [
      "open",
      { status: "refused", view, issues: [] },
      messages.viewRefused({ name: "Mine", reasons: [] }),
    ],
    [
      "save",
      { status: "conflict", view },
      messages.viewConflicted({ command: "save", name: "Mine" }),
    ],
    ["save", { status: "missing" }, messages.viewMissing("save")],
    [
      "open",
      { status: "unreadable", reason: "x" },
      messages.viewUnreadable({ command: "open", reason: "x" }),
    ],
    [
      "save",
      { status: "failed", reason: "x" },
      messages.viewFailed({ command: "save", reason: "x" }),
    ],
  ])("says how a command to %s settled: $status", (command, outcome, text) => {
    expect(describeOutcome(command, outcome)).toBe(text);
  });

  it("gives every reason a view was refused for", () => {
    const issues = ["a", "b"].map((reason) => ({
      code: "invalid" as const,
      parameter: "status",
      field: "status",
      reason,
    }));
    expect(describeOutcome("open", { status: "refused", view, issues })).toBe(
      messages.viewRefused({ name: "Mine", reasons: ["a", "b"] }),
    );
  });

  it("withdraws a confirmation once the query moved, but not a rename", () => {
    expect(describeOutcome("open", { status: "opened", view }, true)).toBe("");
    expect(describeOutcome("save", { status: "saved", view }, true)).toBe("");
    expect(describeOutcome("rename", { status: "saved", view }, true)).toBe(
      messages.viewRenamed("Mine"),
    );
  });
});
