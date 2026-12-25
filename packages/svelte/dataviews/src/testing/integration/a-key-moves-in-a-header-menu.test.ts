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

describe("a key moves in a header menu", () => {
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

  /** The button of a menu, by its name, in the page or in a shadow root. */
  const findMenuButton = (
    name: string,
    tree: Document | ShadowRoot = document,
  ): HTMLButtonElement => {
    const button = [
      ...tree.querySelectorAll<HTMLButtonElement>("button[aria-haspopup]"),
    ].find(
      (one) =>
        (one.getAttribute("aria-label") ??
          tree.getElementById(one.getAttribute("aria-labelledby") ?? "")
            ?.textContent) === name,
    );
    if (button === undefined) throw new Error(`no menu button ${name}`);
    return button;
  };
  /** Let a panel tell of its toggle, a moment after it. */
  const settleToggle = async (): Promise<void> => {
    await tick();
    flushSync();
  };
  /** Open the menu of a button, the focus on its first enabled item. */
  const openMenu = async (name: string): Promise<void> => {
    vi.useRealTimers();
    findMenuButton(name).focus();
    press("ArrowDown");
    await settleToggle();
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

  it("moves nothing by a letter in the settings menu", async () => {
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

  /** The settings': each column's three, some disabled, and the reset. */
  const SETTINGS = "Table settings";

  // Ten places on or back among all a menu draws, its lines and disabled
  // items too, round the ends, then on to the next item that can be chosen:
  // where React's menus over the same columns land.
  it.each([
    { menu: HOST, key: "PageDown", from: 0, to: 0 },
    { menu: HOST, key: "PageUp", from: 1, to: 1 },
    { menu: HOST, key: "PageDown", from: 3, to: 3 },
    { menu: STATUS, key: "PageDown", from: 0, to: 1 },
    { menu: STATUS, key: "PageUp", from: 0, to: 2 },
    { menu: STATUS, key: "PageDown", from: 1, to: 2 },
    { menu: STATUS, key: "PageUp", from: 1, to: 0 },
    { menu: STATUS, key: "PageDown", from: 2, to: 0 },
    { menu: STATUS, key: "PageUp", from: 2, to: 1 },
    { menu: SETTINGS, key: "PageDown", from: 0, to: 0 },
    { menu: SETTINGS, key: "PageUp", from: 0, to: 2 },
    { menu: SETTINGS, key: "PageDown", from: 4, to: 2 },
    { menu: SETTINGS, key: "PageUp", from: 4, to: 6 },
    { menu: SETTINGS, key: "PageDown", from: 7, to: 5 },
    { menu: SETTINGS, key: "PageUp", from: 7, to: 7 },
  ])(
    "moves by $key in '$menu' from item $from to item $to",
    async ({ menu, key, from, to }) => {
      await openMenu(menu);
      const items = [
        ...container.querySelectorAll<HTMLElement>('[role="menuitem"]'),
      ];
      items.at(from)?.focus();

      expect(press(key)).toBe(true);

      expect(items.indexOf(document.activeElement as HTMLElement)).toBe(to);
    },
  );

  it("keeps the letters as a page key moves", async () => {
    await openMenu(STATUS);
    type("m");
    press("PageDown");
    expect(readFocused()).toBe("Move column right");
    expect(type("o")).toBe("Move column left");
  });

  describe("and, as the menu closes, gives the focus back to its button", () => {
    it("at once, and stays where the reader takes it next", async () => {
      await openMenu(HOST);
      press("Escape");
      expect(document.activeElement).toBe(findMenuButton(HOST));

      findMenuButton(STATUS).focus();
      await settleToggle();

      expect(document.activeElement).toBe(findMenuButton(STATUS));
    });

    it("and not to the control the reader was on, where a press focuses no button", async () => {
      container.querySelector<HTMLElement>("tbody input")?.focus();
      expect(document.activeElement).not.toBe(document.body);
      // As in Safari, a click here leaves the focus where it was.
      findMenuButton(HOST).click();
      await settleToggle();
      expect(readFocused()).toBe("Sort ascending");

      press("Escape");
      await settleToggle();

      expect(document.activeElement).toBe(findMenuButton(HOST));
    });

    it("once the choice that moves its column is drawn", async () => {
      await openMenu(HOST);
      type("m");
      press("Enter");
      await settleToggle();

      expect(
        [...container.querySelectorAll("button[aria-haspopup]")].indexOf(
          findMenuButton(HOST),
        ),
      ).toBeGreaterThan(0);
      expect(document.activeElement).toBe(findMenuButton(HOST));
    });

    it("in a shadow root", async () => {
      const host = document.createElement("div");
      document.body.append(host);
      const target = host.attachShadow({ mode: "open" });
      const shadowed = mount(ControlsPage, {
        target,
        props: { provider: createFixtureProvider() },
      });
      flushSync();
      findMenuButton(HOST, target).click();
      await settleToggle();
      expect(target.activeElement?.textContent).toBe("Sort ascending");

      press("Escape");
      await settleToggle();

      expect(target.activeElement).toBe(findMenuButton(HOST, target));
      unmount(shadowed);
      host.remove();
    });
  });
});
