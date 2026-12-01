// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import fitEmbeds from "./fitEmbeds.js";

let root: HTMLElement;
let first: HTMLIFrameElement;
let second: HTMLIFrameElement;
const tell = (data: unknown, source: unknown): void => {
  const event = new MessageEvent("message", { data });
  Object.defineProperty(event, "source", { value: source });
  window.dispatchEvent(event);
};
const askedOf = (frame: HTMLIFrameElement): ReturnType<typeof vi.fn> =>
  (frame.contentWindow as unknown as { postMessage: ReturnType<typeof vi.fn> })
    .postMessage;

beforeEach(() => {
  // The iframes stay out of the document, so the test browser does not try to load a page into them; each is
  // given a window of its own to speak from.
  root = document.createElement("div");
  first = document.createElement("iframe");
  second = document.createElement("iframe");
  root.append(first, second);
  for (const frame of [first, second]) {
    Object.defineProperty(frame, "contentWindow", {
      configurable: true,
      value: { postMessage: vi.fn() },
    });
  }
});

describe("fitEmbeds", () => {
  it("gives the iframe that spoke the height it announced, and leaves the others", () => {
    const stop = fitEmbeds(root);
    tell({ type: "motion:height", height: 412 }, second.contentWindow);
    expect(second.style.height).toBe("412px");
    expect(first.style.height).toBe("");
    stop();
  });
  it("ignores other messages, and heights that are not numbers", () => {
    const stop = fitEmbeds(root);
    tell({ type: "something-else", height: 5 }, first.contentWindow);
    tell({ type: "motion:height", height: "tall" }, first.contentWindow);
    tell(null, first.contentWindow);
    tell("motion:height", first.contentWindow);
    expect(first.style.height).toBe("");
    stop();
  });
  it("asks every iframe for its height when it starts, and again when one loads", () => {
    const stop = fitEmbeds(root);
    expect(askedOf(first)).toHaveBeenCalledWith(
      { type: "motion:measure" },
      "*",
    );
    expect(askedOf(second)).toHaveBeenCalledTimes(1);
    second.dispatchEvent(new Event("load"));
    expect(askedOf(second)).toHaveBeenCalledTimes(2);
    stop();
    second.dispatchEvent(new Event("load"));
    expect(askedOf(second)).toHaveBeenCalledTimes(2);
  });
  it("passes over an iframe that has no window yet", () => {
    Object.defineProperty(first, "contentWindow", { value: null });
    expect(() => fitEmbeds(root)()).not.toThrow();
  });
  it("looks in the whole document when given no place", () => {
    expect(() => fitEmbeds()()).not.toThrow();
  });
  it("stops listening when asked", () => {
    fitEmbeds(root)();
    tell({ type: "motion:height", height: 99 }, first.contentWindow);
    expect(first.style.height).toBe("");
  });
});
