import { describe, expect, it, vi } from "vitest";
import createOptionStop from "./createOptionStop.js";
import type { WalkOption } from "./types.js";

const choice = { kind: "field", field: "cores" } as const;

/** A stop over options named by their ids; a star marks the one selected. */
const createStop = (...names: readonly string[]) => {
  const build = (name: string): WalkOption => ({
    id: name.replace("*", ""),
    selected: name.endsWith("*"),
    option: { id: name, choice, label: name },
  });
  let options = names.map(build);
  const onFocus = vi.fn();
  const stop = createOptionStop(() => options, onFocus);
  return {
    stop,
    onFocus,
    replace: (...next: readonly string[]): void => {
      options = next.map(build);
      stop.follow();
    },
  };
};

describe("createOptionStop", () => {
  it.each([
    { names: ["a", "b"], id: "a", where: "the first option" },
    { names: ["a", "b*"], id: "b", where: "the one selected" },
    { names: [], id: "add-filter:list", where: "the list without one" },
  ])("enters on $where", ({ names, id }) => {
    const { stop, onFocus } = createStop(...names);
    stop.enter();
    expect(stop.read()).toBe(id);
    expect(onFocus).toHaveBeenCalledExactlyOnceWith(id);
  });

  it.each([
    { from: "a", key: "ArrowUp", to: "a" },
    { from: "a", key: "ArrowDown", to: "b" },
    { from: "b", key: "ArrowUp", to: "a" },
    { from: "c", key: "ArrowDown", to: "c" },
    { from: "a", key: "End", to: "c" },
    { from: "c", key: "Home", to: "a" },
  ])("moves from $from to $to by $key", ({ from, key, to }) => {
    const { stop, onFocus } = createStop("a", "b", "c");
    expect(stop.move(from, key)).toBe(true);
    expect(stop.read()).toBe(to);
    expect(onFocus).toHaveBeenCalledExactlyOnceWith(to);
  });

  it("moves by no other key, and from no other control", () => {
    const { stop, onFocus } = createStop("a", "b");
    expect(stop.move("a", "x")).toBe(false);
    expect(stop.move("elsewhere", "End")).toBe(false);
    expect(onFocus).not.toHaveBeenCalled();
  });

  it("follows the focus to an option, and stays as it leaves", () => {
    const { stop, onFocus } = createStop("a", "b");
    stop.arrive("b");
    expect(stop.read()).toBe("b");
    stop.arrive(null);
    expect(stop.read()).toBe("b");
    expect(onFocus).not.toHaveBeenCalled();
  });

  it("stays on its option in another place, and gives way as it goes", () => {
    const { stop, onFocus, replace } = createStop("a", "b", "c");
    stop.arrive("c");
    replace("c", "a", "b");
    expect(stop.read()).toBe("c");
    expect(onFocus).not.toHaveBeenCalled();
    replace("a", "b");
    expect(stop.read()).toBe("a");
    expect(onFocus).toHaveBeenLastCalledWith("a");
    replace();
    expect(onFocus).toHaveBeenLastCalledWith("add-filter:list");
    replace("d");
    expect(onFocus).toHaveBeenLastCalledWith("d");
  });

  it("gives way to the last option where its place is gone too", () => {
    const { stop, onFocus, replace } = createStop("a", "b", "c");
    stop.arrive("c");
    replace("a", "b");
    expect(stop.read()).toBe("b");
    expect(onFocus).toHaveBeenLastCalledWith("b");
  });

  it("asks for no focus while focus is elsewhere, or once dropped", () => {
    const { stop, onFocus, replace } = createStop("a", "b");
    stop.arrive("b");
    stop.arrive("elsewhere");
    replace("a");
    expect(stop.read()).toBe("a");
    stop.arrive("a");
    stop.drop();
    expect(stop.read()).toBe("add-filter:list");
    replace("d");
    expect(onFocus).not.toHaveBeenCalled();
  });
});
