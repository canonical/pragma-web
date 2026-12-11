import type { DisplayStatus } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ListStatus from "./ListStatus.js";

const english = resolveMessages();

describe("ListStatus", () => {
  it.each<[DisplayStatus, string]>([
    [
      { status: "failed", reason: "offline" },
      english.statusFailed({ reason: "offline" }),
    ],
    [
      { status: "refused", reason: "melted is not a status" },
      english.statusRefused("melted is not a status"),
    ],
    [
      { status: "refresh-failed", reason: "offline" },
      english.statusRefreshFailed({ reason: "offline" }),
    ],
    [
      { status: "stale", reason: "offline" },
      english.statusStale({ reason: "offline" }),
    ],
    [{ status: "no-access" }, english.statusNoAccess({})],
    [{ status: "no-results" }, english.statusNoResults({})],
    [{ status: "no-data" }, english.statusNoData],
  ])("says a settled %o as a status message", (status, text) => {
    render(<ListStatus status={status} messages={english} />);
    expect(screen.getByRole("status")).toHaveTextContent(text);
    expect(screen.getByRole("status")).toHaveAttribute(
      "data-status",
      status.status,
    );
  });

  it.each<[DisplayStatus, string]>([
    [{ status: "pending" }, english.statusPending],
  ])("shows a passing %o without announcing it", (status, text) => {
    const view = render(<ListStatus status={status} messages={english} />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(view.container).toHaveTextContent(text);
  });

  it.each<DisplayStatus>([{ status: "no-data" }, { status: "pending" }])(
    "takes the native props of its root on %o, keeping its own status",
    (status) => {
      const { container } = render(
        <ListStatus
          status={status}
          messages={english}
          className="extra"
          title="From the list"
        />,
      );
      const root = container.querySelector("[data-status]");
      expect(root).toHaveClass("extra");
      expect(root).toHaveAttribute("title", "From the list");
      expect(root).toHaveAttribute("data-status", status.status);
    },
  );
});
