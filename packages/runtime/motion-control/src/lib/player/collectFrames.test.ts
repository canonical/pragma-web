// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import collectFrames from "./collectFrames.js";

const page = (html: string): HTMLElement => {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root;
};

describe("collectFrames", () => {
  it("takes every element with data-frame, by its name", () => {
    const frames = collectFrames(
      page(
        '<div data-frame="a"><p>one</p></div><div data-frame="b"></div><div></div>',
      ),
    );
    expect(Object.keys(frames)).toEqual(["a", "b"]);
    expect(frames.a).toEqual({
      id: "a",
      code: "",
      view: "",
      state: "",
      later: false,
      device: "phone",
      html: "<p>one</p>",
    });
  });
  it("also files a frame under its code", () => {
    const frames = collectFrames(
      page('<div data-frame="board.1" data-code="C1"></div>'),
    );
    expect(frames.C1).toBe(frames["board.1"]);
  });
  it("reads the state, the device and the later flag from the element", () => {
    const frames = collectFrames(
      page(
        '<div data-frame="a" data-state="rest" data-device="wide" class="later"></div>',
      ),
    );
    expect(frames.a).toMatchObject({
      state: "rest",
      device: "wide",
      later: true,
    });
  });
  it("fills in what the page says about a frame, the element's own attributes first", () => {
    const meta = [
      { id: "a", code: "A1", view: "board", state: "open", device: "wide" },
    ];
    const frames = collectFrames(
      page('<div data-frame="a" data-state="rest"></div>'),
      meta,
    );
    expect(frames.a).toMatchObject({
      code: "A1",
      view: "board",
      state: "rest",
      device: "wide",
    });
    expect(frames.A1).toBe(frames.a);
    expect(
      collectFrames(page('<div data-frame="a"></div>'), meta).a?.state,
    ).toBe("open");
  });
  it("follows the profile for the device and the later class", () => {
    const frames = collectFrames(
      page('<div data-frame="a" class="v2"></div>'),
      [],
      { laterClass: "v2", deviceOf: () => "watch" },
    );
    expect(frames.a).toMatchObject({ later: true, device: "watch" });
  });
  it("names a frame with an empty data-frame by nothing", () => {
    const root = page("<div data-frame></div>");
    const element = root.firstElementChild as HTMLElement;
    Object.defineProperty(element, "dataset", { value: {} });
    expect(Object.keys(collectFrames(root))).toEqual([""]);
  });
});
