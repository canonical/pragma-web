/**
 * EntityHeader through the real page fan-out (see `entityPageHarness`):
 * the identity block renders name, URI, tier, and summary from the
 * captured fixture, never the network.
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { FetchFunction } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import componentEntityRecordsButton from "../__fixtures__/componentEntityRecordsButton.js";
import { BUTTON_URI, entityPageAt } from "../__fixtures__/entityPageHarness.js";

const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

describe("EntityHeader", () => {
  it("renders the identity block: h1 name, uri code line, tier, summary", () => {
    const fetchFn = createFetchSpy();
    const { container } = render(
      entityPageAt(BUTTON_URI, componentEntityRecordsButton, fetchFn),
    );

    const heading = screen.getByRole("heading", { level: 1, name: "Button" });
    expect(heading.id).toBe("component-entity-title");
    const header = container.querySelector(".ds.entity-header");
    expect(header).not.toBeNull();
    expect(header?.querySelector("code")?.textContent).toBe(BUTTON_URI);
    expect(header?.querySelector("dt")?.textContent).toBe("Tier");
    expect(header?.querySelector("dd")?.textContent).toBe("Global");
    expect(header?.textContent).toContain(
      "Buttons trigger actions within an interface",
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("copies the compact identifier and reports clipboard failures", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    try {
      render(
        entityPageAt(
          BUTTON_URI,
          componentEntityRecordsButton,
          createFetchSpy(),
        ),
      );
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
      await waitFor(() =>
        expect(screen.getByRole("status")).toHaveTextContent("Copied"),
      );
      expect(writeText).toHaveBeenCalledWith(BUTTON_URI);
      writeText.mockRejectedValueOnce(new Error("Clipboard denied"));
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
      await waitFor(() =>
        expect(screen.getByRole("status")).toHaveTextContent("Could not copy"),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
