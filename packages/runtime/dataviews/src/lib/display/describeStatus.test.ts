import { describe, expect, it } from "vitest";
import { resolveMessages } from "../messages/index.js";
import describeStatus from "./describeStatus.js";
import type { DisplayStatus } from "./types.js";

const messages = resolveMessages();
const noun = { singular: "machine", plural: "machines" };

describe("describeStatus", () => {
  it.each<[DisplayStatus, string]>([
    [{ status: "pending" }, messages.statusPending],
    [{ status: "no-data" }, messages.statusNoData],
    [{ status: "refused", reason: "x" }, messages.statusRefused("x")],
    [
      { status: "failed", reason: "x" },
      messages.statusFailed({ reason: "x", noun }),
    ],
    [
      { status: "refresh-failed", reason: "x" },
      messages.statusRefreshFailed({ reason: "x", noun }),
    ],
    [
      { status: "stale", reason: "x" },
      messages.statusStale({ reason: "x", noun }),
    ],
    [{ status: "no-access" }, messages.statusNoAccess({ noun })],
    [{ status: "no-results" }, messages.statusNoResults({ noun })],
  ])("words $status by its own message", (status, text) => {
    expect(describeStatus(status, messages, { noun })).toBe(text);
  });

  it("leaves a message its own word where the records have no name", () => {
    expect(
      describeStatus({ status: "no-results" }, messages, { noun: undefined }),
    ).toBe(messages.statusNoResults({ noun: undefined }));
  });
});
