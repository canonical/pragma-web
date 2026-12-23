// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import moveFocus from "./moveFocus.js";

const find = <TElement extends HTMLElement>(id: string): TElement => {
  const element = document.querySelector<TElement>(`[data-control="${id}"]`);
  if (element === null) throw new Error(`no control "${id}"`);
  return element;
};

const mount = (): HTMLElement => {
  document.body.innerHTML = `
    <button data-control="before">Before</button>
    <section>
      <button data-control="remove">Remove</button>
      <input data-control="entry" value="ready">
      <input data-control="choice" type="checkbox">
    </section>
    <button data-control="after">After</button>`;
  const part = document.querySelector("section");
  if (part === null) throw new Error("the page holds a section");
  return part;
};

const readFocused = (): string | null | undefined =>
  document.activeElement?.getAttribute("data-control");

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("moveFocus", () => {
  it("focuses the control asked for, or the first that is there", () => {
    const part = mount();
    moveFocus(part, { kind: "control", id: "remove" });
    expect(readFocused()).toBe("remove");
    moveFocus(part, { kind: "first", ids: ["gone", "choice"] });
    expect(readFocused()).toBe("choice");
    moveFocus(part, { kind: "control", id: "gone" });
    expect(readFocused()).toBe("choice");
  });

  it("goes on from the end of a text field, and keeps the caret of one in use", () => {
    const part = mount();
    const entry = find<HTMLInputElement>("entry");
    entry.setSelectionRange(0, 0);
    moveFocus(part, { kind: "control", id: "entry" });
    expect(entry.selectionStart).toBe(5);
    entry.setSelectionRange(2, 2);
    moveFocus(part, { kind: "control", id: "entry" });
    expect(entry.selectionStart).toBe(2);
  });

  it("leaves a reader who went elsewhere there", () => {
    const part = mount();
    find("after").focus();
    moveFocus(part, { kind: "control", id: "entry" });
    expect(readFocused()).toBe("after");
  });

  it("leaves focus the part still has, where only lost focus is to move", () => {
    const part = mount();
    find("remove").focus();
    moveFocus(part, { kind: "control", id: "entry" }, { onlyIfLost: true });
    expect(readFocused()).toBe("remove");
    find("remove").blur();
    moveFocus(part, { kind: "control", id: "entry" }, { onlyIfLost: true });
    expect(readFocused()).toBe("entry");
  });

  it("takes focus from a control of the part that was disabled under it", () => {
    const part = mount();
    /** Disable a control with the focus, which jsdom and Firefox leave there. */
    const disable = (id: string): void => {
      const control = find<HTMLButtonElement>(id);
      control.focus();
      control.disabled = true;
      expect(readFocused()).toBe(id);
      moveFocus(part, { kind: "control", id: "entry" }, { onlyIfLost: true });
    };
    // One elsewhere is not the part's to take focus from.
    disable("after");
    expect(readFocused()).toBe("after");
    disable("remove");
    expect(readFocused()).toBe("entry");
  });

  it("goes past the part, or to the page with nothing there", () => {
    const part = mount();
    // jsdom lays nothing out: every element counts as laid out here.
    const boxes: DOMRectList = Object.assign([new DOMRect()], {
      item: () => null,
    });
    const layout = vi
      .spyOn(Element.prototype, "getClientRects")
      .mockReturnValue(boxes);
    find("entry").focus();
    moveFocus(part, { kind: "beyond", direction: "forward" });
    expect(readFocused()).toBe("after");
    layout.mockRestore();
    find("entry").focus();
    moveFocus(part, { kind: "beyond", direction: "forward" });
    expect(document.activeElement).toBe(document.body);
    moveFocus(part, { kind: "beyond", direction: "backward" });
    expect(document.activeElement).toBe(document.body);
  });
});
