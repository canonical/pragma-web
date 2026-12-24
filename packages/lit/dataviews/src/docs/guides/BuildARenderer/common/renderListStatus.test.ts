import type { DisplayStatus } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderListStatus from "./renderListStatus.js";

const english = resolveMessages();
const reason = "offline";

const drawLine = (status: DisplayStatus): Element | null =>
  drawTemplate(renderListStatus(status, english, undefined)).querySelector("p");

describe("renderListStatus", () => {
  it.each<[DisplayStatus, string]>([
    [{ status: "failed", reason }, english.statusFailed({ reason })],
    [{ status: "refused", reason }, english.statusRefused(reason)],
    [
      { status: "refresh-failed", reason },
      english.statusRefreshFailed({ reason }),
    ],
    [{ status: "stale", reason }, english.statusStale({ reason })],
    [{ status: "no-access" }, english.statusNoAccess({})],
    [{ status: "no-results" }, english.statusNoResults({})],
    [{ status: "no-data" }, english.statusNoData],
  ])("says a settled %o as a status message", (status, text) => {
    const line = drawLine(status);

    expect(line?.getAttribute("role")).toBe("status");
    expect(line?.getAttribute("data-status")).toBe(status.status);
    expect(line?.textContent).toBe(text);
  });

  it("shows that it is loading without announcing it", () => {
    const line = drawLine({ status: "pending" });

    expect(line?.hasAttribute("role")).toBe(false);
    expect(line?.textContent).toBe(english.statusPending);
  });
});
