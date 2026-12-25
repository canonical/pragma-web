// @vitest-environment jsdom
import { installPopoverStandIn } from "@canonical/dataviews-core/testing";
import { flushSync, mount, tick, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ControlsPage, createFixtureProvider } from "../../../testing/index.js";

/** Press a key on whatever has the focus, and answer whether it was taken. */
const press = (key: string, held: KeyboardEventInit = {}): boolean => {
  const taken = !document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      ...held,
    }),
  );
  flushSync();
  return taken;
};
/** Type one letter after another, and read what then has the focus. */
const type = (letters: string): string => {
  for (const letter of letters) press(letter);
  return readFocused();
};
const readFocused = (): string => document.activeElement?.textContent ?? "";

describe("a letter moves in a header menu", () => {
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount>;
  let uninstallPopovers: () => void;
  beforeEach(() => {
    uninstallPopovers = installPopoverStandIn();
    page = mount(ControlsPage, {
      target: container,
      props: { provider: createFixtureProvider() },
    });
    flushSync();
  });
  afterEach(() => {
    vi.useRealTimers();
    unmount(page);
    uninstallPopovers();
  });

  /** Open the menu of a button, the focus on its first enabled item. */
  const openMenu = async (name: string): Promise<void> => {
    vi.useRealTimers();
    const button = [
      ...container.querySelectorAll<HTMLButtonElement>("button[aria-haspopup]"),
    ].find(
      (one) =>
        (one.getAttribute("aria-label") ??
          document.getElementById(one.getAttribute("aria-labelledby") ?? "")
            ?.textContent) === name,
    );
    if (button === undefined) throw new Error(`no menu button ${name}`);
    button.focus();
    press("ArrowDown");
    // The panel tells of its toggle a moment after it.
    await tick();
    flushSync();
    vi.useFakeTimers();
  };
  /** The host's items: both sorts, Hide, a disabled Move left, Move right. */
  const HOST = "Column options for Host";
  /** The status's: Hide, Move left, Move right. */
  const STATUS = "Column options for Status";

  it("moves to the first enabled item whose words begin with it", async () => {
    await openMenu(HOST);
    expect(readFocused()).toBe("Sort ascending");
    expect(type("m")).toBe("Move column right");
  });

  it("searches from the top, whatever has the focus and whatever the case", async () => {
    await openMenu(HOST);
    press("End");
    press("S", { shiftKey: true });
    expect(readFocused()).toBe("Sort ascending");
  });

  it("joins the letters typed within 700 ms of each other", async () => {
    await openMenu(STATUS);
    expect(type("mo")).toBe("Move column left");
    vi.advanceTimersByTime(699);
    // `moh`: nothing begins with it.
    expect(type("h")).toBe("Move column left");
    vi.advanceTimersByTime(699);
    expect(type("h")).toBe("Move column left");
    vi.advanceTimersByTime(700);
    expect(type("h")).toBe("Hide column");
  });

  it("keeps the letters as an arrow key moves", async () => {
    await openMenu(STATUS);
    type("m");
    press("Home");
    expect(type("o")).toBe("Move column left");
  });

  it("goes round the items that begin with a repeated letter", async () => {
    await openMenu(STATUS);
    expect(type("m")).toBe("Move column left");
    expect(type("m")).toBe("Move column right");
    expect(type("m")).toBe("Move column left");
  });

  it("leaves a letter pressed with Control or Meta to the browser", async () => {
    await openMenu(HOST);
    expect(press("m", { ctrlKey: true })).toBe(false);
    expect(press("m", { metaKey: true })).toBe(false);
    expect(readFocused()).toBe("Sort ascending");
    expect(press("m", { altKey: true })).toBe(true);
    expect(readFocused()).toBe("Move column right");
  });

  it("chooses the item on Space, which joins no letters", async () => {
    await openMenu(HOST);
    type("sort");
    expect(press(" ")).toBe(true);
    expect(
      container.querySelector("th[aria-sort]")?.getAttribute("aria-sort"),
    ).toBe("ascending");
  });

  it("forgets the letters as the menu closes", async () => {
    await openMenu(HOST);
    expect(type("s")).toBe("Sort ascending");
    press("Tab");
    await tick();
    await openMenu(HOST);
    // `sm`, were the first letter kept: nothing begins with it.
    expect(type("m")).toBe("Move column right");
  });

  it("moves nothing in the settings menu", async () => {
    await openMenu("Table settings");
    const first = readFocused();
    expect(first).not.toBe("");
    for (const letter of "hmsr") {
      expect(press(letter)).toBe(true);
      expect(readFocused()).toBe(first);
      // Each letter is looked for alone.
      vi.advanceTimersByTime(700);
    }
  });
});
