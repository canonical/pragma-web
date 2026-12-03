// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import announceHeight from "./announceHeight.js";

let resized: (() => void) | undefined;
const disconnect = vi.fn();
const observe = vi.fn();

beforeEach(() => {
  resized = undefined;
  disconnect.mockClear();
  observe.mockClear();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const sized = (height: number): HTMLElement => {
  const element = document.createElement("div");
  Object.defineProperty(element, "scrollHeight", {
    configurable: true,
    get: () => height,
  });
  return element;
};

describe("announceHeight", () => {
  it("tells the target the height at once, and again when it changes", () => {
    const target = { postMessage: vi.fn() } as unknown as Window;
    const element = sized(320);
    announceHeight(element, target);
    expect(observe).toHaveBeenCalledWith(element);
    expect(target.postMessage).toHaveBeenLastCalledWith(
      { type: "motion:height", height: 320 },
      "*",
    );
    Object.defineProperty(element, "scrollHeight", { get: () => 480 });
    resized?.();
    expect(target.postMessage).toHaveBeenLastCalledWith(
      { type: "motion:height", height: 480 },
      "*",
    );
  });
  it("tells the parent window when no target is given", () => {
    const post = vi
      .spyOn(window.parent, "postMessage")
      .mockImplementation(() => {});
    announceHeight(sized(10));
    expect(post).toHaveBeenCalledWith(
      { type: "motion:height", height: 10 },
      "*",
    );
  });
  it("tells again when the embedding page asks, and not for other messages", () => {
    const target = { postMessage: vi.fn() } as unknown as Window;
    const stop = announceHeight(sized(64), target);
    const say = (data: unknown): boolean =>
      window.dispatchEvent(new MessageEvent("message", { data }));
    say({ type: "something-else" });
    say(null);
    expect(target.postMessage).toHaveBeenCalledTimes(1);
    say({ type: "motion:measure" });
    expect(target.postMessage).toHaveBeenCalledTimes(2);
    stop();
    say({ type: "motion:measure" });
    expect(target.postMessage).toHaveBeenCalledTimes(2);
  });
  it("stops when asked", () => {
    announceHeight(sized(10), { postMessage: vi.fn() } as unknown as Window)();
    expect(disconnect).toHaveBeenCalled();
  });
});
