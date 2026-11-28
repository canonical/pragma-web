import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PendingStatus from "./PendingStatus.js";

describe("PendingStatus", () => {
  it("draws an empty status first, as a server would", () => {
    expect(renderToString(<PendingStatus>Loading…</PendingStatus>)).toBe(
      '<p class="ds renderer-switch-pending-status" role="status"></p>',
    );
  });

  it("says its words once it is on the page", () => {
    render(<PendingStatus>Loading…</PendingStatus>);
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
  });

  it("spreads the caller's native props onto its paragraph", () => {
    render(
      <PendingStatus id="pending" className="quiet">
        Loading…
      </PendingStatus>,
    );
    expect(screen.getByRole("status")).toHaveAttribute("id", "pending");
    expect(screen.getByRole("status")).toHaveClass(
      "ds",
      "renderer-switch-pending-status",
      "quiet",
    );
  });
});
