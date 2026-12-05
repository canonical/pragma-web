import { act } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withTooltip } from "./index.js";

/**
 * Unlike withTooltip.tests.tsx, this file deliberately does NOT mock
 * `createPortal` — it exercises the real server/client contract: server HTML
 * carrying the message must hydrate without a recoverable error (React 19
 * reports hydration mismatches through `onRecoverableError`, not
 * `console.error`), and the message stays beside its target.
 */
describe("withTooltip (hydration)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("hydrates server HTML carrying the message with no recoverable error", () => {
    const Trigger = () => <button type="button">Trigger</button>;
    const Tooltipped = withTooltip(Trigger, "Helpful message");
    const ui = <Tooltipped />;

    const container = document.createElement("div");
    container.innerHTML = renderToString(ui);
    document.body.appendChild(container);

    // The message is in the server HTML, so it works before any script runs.
    expect(container.textContent).toContain("Helpful message");

    // A hydration mismatch surfaces here in React 19; assert it never fires.
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(container, ui, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();

    // After hydration the message is still the one beside its target, and
    // the area is marked hydrated.
    const message = container.querySelector(".ds.tooltip .text");
    expect(message?.textContent).toBe("Helpful message");
    expect(message?.closest(".ds.tooltip-area")).toHaveAttribute(
      "data-hydrated",
    );

    // Unmounting runs the effect cleanups, which cancel pending debounced work;
    // a timer left behind would fire after the test environment is torn down.
    act(() => {
      root?.unmount();
    });
    expect(vi.getTimerCount()).toBe(0);
  });
});
