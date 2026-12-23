// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import findTabStopBeyond from "./findTabStopBeyond.js";

/** A page with a control on either side of a bar holding a toolbar. */
const mount = (): HTMLElement => {
  document.body.innerHTML = `
    <button id="before">Before</button>
    <button id="hidden-before" tabindex="-1">Skipped</button>
    <div id="bar">
      <div role="toolbar"><button id="inside">Inside</button></div>
      <button id="clear">Clear</button>
    </div>
    <button id="off" disabled>Off</button>
    <div id="host"></div>`;
  const after = document.createElement("a");
  after.id = "after";
  after.href = "#x";
  find("host").attachShadow({ mode: "open" }).append(after);
  return find("bar");
};

const find = (id: string): HTMLElement => {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`no element "${id}"`);
  return element;
};

/** jsdom lays nothing out: each test says how many boxes an element has. */
const layOut = (boxes: number): void => {
  const rects: DOMRectList = Object.assign(
    Array.from({ length: boxes }, () => new DOMRect()),
    { item: () => null },
  );
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue(rects);
};

beforeEach(() => layOut(1));

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("findTabStopBeyond", () => {
  it("finds the next after the toolbar, in the bar or past it in a shadow root", () => {
    const bar = mount();
    expect(findTabStopBeyond(bar, "forward")?.id).toBe("clear");
    find("clear").remove();
    expect(findTabStopBeyond(bar, "forward")?.id).toBe("after");
  });

  it("finds the last before the toolbar", () => {
    expect(findTabStopBeyond(mount(), "backward")?.id).toBe("before");
  });

  it("goes past the part itself where it holds no toolbar", () => {
    mount();
    expect(findTabStopBeyond(find("before"), "forward")?.id).toBe("inside");
    expect(findTabStopBeyond(find("before"), "backward")).toBeUndefined();
  });

  it("finds none where nothing that way is laid out", () => {
    const bar = mount();
    layOut(0);
    expect(findTabStopBeyond(bar, "forward")).toBeUndefined();
    expect(findTabStopBeyond(bar, "backward")).toBeUndefined();
  });
});
