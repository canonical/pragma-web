// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import defaultProfile from "./defaultProfile.js";

const make = (html: string): HTMLElement => {
  const holder = document.createElement("div");
  holder.innerHTML = html;
  return holder.firstElementChild as HTMLElement;
};

describe("defaultProfile", () => {
  it("has a shell with a screen for a phone and for a wide screen", () => {
    expect(
      make(defaultProfile.shells.phone ?? "").querySelector(".mo-screen"),
    ).not.toBeNull();
    expect(
      make(defaultProfile.shells.wide ?? "").querySelector(".mo-screen"),
    ).not.toBeNull();
  });
  it("takes a frame's device from data-device, or a phone", () => {
    expect(
      defaultProfile.deviceOf(make('<div data-device="wide"></div>')),
    ).toBe("wide");
    expect(defaultProfile.deviceOf(make("<div></div>"))).toBe("phone");
  });
  it("reads and writes an input, a textarea and a plain element", () => {
    const input = make('<input value="abc">');
    const area = make("<textarea>abc</textarea>");
    const plain = make("<p data-mo-line>abc</p>");
    for (const line of [input, area, plain]) {
      expect(defaultProfile.readLine(line)).toBe("abc");
      defaultProfile.writeLine(line, "ab");
      expect(defaultProfile.readLine(line)).toBe("ab");
    }
  });
  it("reads nothing from an element with no text", () => {
    const empty = make("<p></p>");
    Object.defineProperty(empty, "textContent", { value: null });
    expect(defaultProfile.readLine(empty)).toBe("");
  });
  it("lets a slide carry the element it started on, and keeps nothing in place", () => {
    const row = make("<p></p>");
    expect(defaultProfile.slideTarget(row)).toBe(row);
    expect(defaultProfile.stick(row)).toBeUndefined();
    expect(defaultProfile.settle(row)).toBeUndefined();
    expect(defaultProfile.onScroll(row)).toBeUndefined();
  });
  it("names a frame by its id and its state", () => {
    expect(defaultProfile.describe({ id: "board.1", state: "rest" })).toBe(
      "board.1 · rest",
    );
    expect(defaultProfile.describe({ id: "board.1", state: "" })).toBe(
      "board.1",
    );
  });
});
