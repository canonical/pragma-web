// @vitest-environment jsdom
import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ControlsPage, createFixtureProvider } from "../../../testing/index.js";

describe("the action bar describes its deselect control", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows a tooltip a moment after the focus rests on it, and Escape closes it", async () => {
    const provider = createFixtureProvider();
    provider.store.selection.set(["m-1", "m-2"]);
    const page = mount(ControlsPage, {
      target: document.body,
      props: { provider },
    });
    flushSync();
    const deselect =
      document.querySelector<HTMLButtonElement>("button.deselect");
    const tooltip = document.querySelector('[role="tooltip"]');
    expect(tooltip?.textContent).toBe("Deselect 2 machines");
    expect(deselect?.getAttribute("aria-describedby")).toBe(tooltip?.id);
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");

    deselect?.focus();
    await vi.advanceTimersByTimeAsync(399);
    flushSync();
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");
    await vi.advanceTimersByTimeAsync(1);
    flushSync();
    expect(tooltip?.getAttribute("aria-hidden")).toBe("false");

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    flushSync();
    expect(tooltip?.getAttribute("aria-hidden")).toBe("true");

    unmount(page);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });
});
