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

  it.each([
    ["a disclosure", "<details><summary id='next'>More</summary></details>"],
    ["editable content", "<div contenteditable id='next'>Note</div>"],
    [
      "the checked radio of a group",
      "<input type='radio' name='a'><input type='radio' name='a' checked id='next'>",
    ],
    [
      "the first radio where none is checked",
      "<input type='radio' name='a' id='next'><input type='radio' name='a'>",
    ],
    [
      "a radio beside another group's",
      "<input type='radio' name='a' id='next'><input type='radio' name='b' checked>",
    ],
    [
      "a radio with no name, in no group",
      "<input type='radio' id='next'><input type='radio' checked>",
    ],
    [
      "a radio whose group's checked one is disabled",
      "<input type='radio' name='a' id='next'><input type='radio' name='a' checked disabled>",
    ],
    [
      "what follows an inert control",
      "<div inert><button>Off</button></div><button id='next'>Next</button>",
    ],
    [
      "what follows a folded control",
      "<details><summary tabindex='-1'>More</summary><button>Kept back</button></details><button id='next'>Next</button>",
    ],
  ])("finds %s", (_what, markup) => {
    const bar = mount();
    find("clear").remove();
    bar.insertAdjacentHTML("afterend", markup);
    expect(findTabStopBeyond(bar, "forward")?.id).toBe("next");
  });

  it("finds the last radio on the way back where none is checked", () => {
    const bar = mount();
    bar.insertAdjacentHTML(
      "beforebegin",
      "<input type='radio' name='a'><input type='radio' name='a' id='next'>",
    );
    expect(findTabStopBeyond(bar, "backward")?.id).toBe("next");
  });

  it("finds none where nothing that way is laid out", () => {
    const bar = mount();
    layOut(0);
    expect(findTabStopBeyond(bar, "forward")).toBeUndefined();
    expect(findTabStopBeyond(bar, "backward")).toBeUndefined();
  });
});
