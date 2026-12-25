import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import createTypeAhead from "./createTypeAhead.js";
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

describe("createTypeAhead", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** Types letters in one menu, each from the item the one before found. */
  const start = () => {
    const typeAhead = createTypeAhead();
    let current = "asc";
    return {
      typeAhead,
      type: (letters: string, from = current): string => {
        current = from;
        for (const letter of letters) {
          current = typeAhead.type(letter, ENTRIES, current) ?? current;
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
    const { type, typeAhead } = start();

    expect(type("sort d")).toBe("desc");
    expect(typeAhead.type("x", ENTRIES, "desc")).toBeUndefined();
    expect(typeAhead.type("h", ENTRIES, "desc")).toBeUndefined();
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
    const { type, typeAhead } = start();

    type("m");
    typeAhead.forget();

    expect(vi.getTimerCount()).toBe(0);
    expect(type("h")).toBe("hide");
  });

  it("needs no bundler to give the page a `process`", () => {
    const { type } = start();
    vi.stubGlobal("process", undefined);

    expect(type("m")).toBe("right");
  });
});
