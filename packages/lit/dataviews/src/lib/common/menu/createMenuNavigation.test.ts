import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import createMenuNavigation from "./createMenuNavigation.js";
import type { MenuEntry } from "./types.js";

const item = (key: string, words?: string, disabled = false): MenuEntry => ({
  kind: "item",
  key,
  label: words ?? key,
  words,
  disabled,
});

const ENTRIES: readonly MenuEntry[] = [
  item("reason", "Moving waits", true),
  { kind: "separator", key: "line" },
  item("asc", "Sort ascending"),
  item("desc", "Sort descending"),
  item("hide", "Hide column"),
  item("left", "Move column left", true),
  item("right", "Move column right"),
  item("last", "Move column last"),
  item("drawn"),
];

describe("createMenuNavigation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** Types letters in one menu, each from the item the one before found. */
  const start = () => {
    const navigation = createMenuNavigation();
    let current = "asc";
    return {
      navigation,
      type: (letters: string, from = current): string => {
        current = from;
        for (const letter of letters) {
          current = navigation.type(letter, ENTRIES, current) ?? current;
        }
        return current;
      },
    };
  };

  it("finds the first enabled item whose words begin with the letter, from the top and in either case", () => {
    expect(start().type("m")).toBe("right");
    expect(start().type("M")).toBe("right");
    expect(start().type("s", "last")).toBe("asc");
  });

  it("joins the letters typed, those that find nothing too", () => {
    const { type, navigation } = start();

    expect(type("sort d")).toBe("desc");
    expect(navigation.type("x", ENTRIES, "desc")).toBeUndefined();
    expect(navigation.type("h", ENTRIES, "desc")).toBeUndefined();
  });

  it("forgets the letters 700 ms after the last of them", () => {
    const { type } = start();

    type("m");
    vi.advanceTimersByTime(699);
    // `mh`: nothing begins with it.
    expect(type("h")).toBe("right");
    vi.advanceTimersByTime(699);
    expect(type("h")).toBe("right");
    vi.advanceTimersByTime(700);
    expect(type("h")).toBe("hide");
  });

  it("goes round the items that begin with a repeated letter", () => {
    const { type } = start();

    expect(type("m")).toBe("right");
    expect(type("m")).toBe("last");
    expect(type("m")).toBe("right");
  });

  it("takes a letter in the other case for another letter", () => {
    // `mM` is looked for as it stands, and nothing begins with it.
    expect(start().type("mM")).toBe("right");
  });

  it("finds no item that gives no words", () => {
    expect(start().type("d")).toBe("asc");
  });

  it("starts again once told to forget, and leaves no timer", () => {
    const { type, navigation } = start();

    type("m");
    navigation.forget();

    expect(vi.getTimerCount()).toBe(0);
    expect(type("h")).toBe("hide");
  });

  it("needs no bundler to give the page a `process`", () => {
    const { type } = start();
    vi.stubGlobal("process", undefined);

    expect(type("m")).toBe("right");
  });

  describe("by ten entries", () => {
    const { jump } = createMenuNavigation();
    // Twelve entries round: ten on is two back.
    const LONG: readonly MenuEntry[] = [
      item("a"),
      item("b", undefined, true),
      item("c"),
      { kind: "separator", key: "one" },
      item("d"),
      item("e"),
      { kind: "separator", key: "two" },
      item("f"),
      item("g"),
      item("h"),
      item("i", undefined, true),
      item("j", undefined, true),
    ];

    it.each([
      { key: "PageDown", from: "a", to: "a" },
      { key: "PageDown", from: "c", to: "a" },
      { key: "PageDown", from: "e", to: "d" },
      { key: "PageDown", from: "g", to: "f" },
      { key: "PageUp", from: "a", to: "c" },
      { key: "PageUp", from: "c", to: "d" },
      { key: "PageUp", from: "d", to: "e" },
      { key: "PageUp", from: "h", to: "h" },
    ] as const)("$key goes from $from to $to", ({ key, from, to }) => {
      expect(jump(key, LONG, from) ?? from).toBe(to);
    });

    it("moves nowhere where no item has the focus", () => {
      expect(jump("PageDown", LONG, null)).toBeUndefined();
    });
  });
});
