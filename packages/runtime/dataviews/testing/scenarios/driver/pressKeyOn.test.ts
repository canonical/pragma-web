// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import attachMarkup from "./attachMarkup.js";
import createFieldEditor from "./createFieldEditor.js";
import press from "./pressKeyOn.js";
import type { PressedKey } from "./types.js";

/** Press a key on a page that draws at once. */
const flush = (work: () => unknown): void => {
  work();
};
const pressKeyOn = (key: PressedKey): void =>
  press(key, createFieldEditor(flush), flush);

/** A page of controls, by position. */
const buildControls = (markup: string): readonly HTMLElement[] =>
  Array.from(attachMarkup(markup).querySelectorAll<HTMLElement>("*"));

describe("pressKeyOn", () => {
  it("moves the focus by Tab, into a shadow root and off the last stop", () => {
    const [first, host] = buildControls(
      "<button>1</button><div><template><button>2</button></template></div>",
    );
    first?.focus();
    pressKeyOn({ key: "Tab" });
    expect(document.activeElement).toBe(host);
    pressKeyOn({ key: "Tab", shift: true });
    expect(document.activeElement).toBe(first);
    pressKeyOn({ key: "Tab", shift: true });
    expect(document.activeElement).toBe(document.body);
  });

  it("leaves by Tab from where it is, even where Tab would not stop", () => {
    const [first, roving, last] = buildControls(
      '<button>1</button><button tabindex="-1">2</button><button>3</button>',
    );
    roving?.focus();
    pressKeyOn({ key: "Tab" });
    expect(document.activeElement).toBe(last);
    roving?.focus();
    pressKeyOn({ key: "Tab", shift: true });
    expect(document.activeElement).toBe(first);
  });

  it("ticks the next radio of the group by an arrow, round its ends", () => {
    const [first, , last] = buildControls(
      '<input type="radio" name="a" checked><input type="radio" name="b"><input type="radio" name="a">',
    );
    first?.focus();
    pressKeyOn({ key: "ArrowDown" });
    expect(last).toHaveProperty("checked", true);
    expect(document.activeElement).toBe(last);
    pressKeyOn({ key: "ArrowRight" });
    expect(first).toHaveProperty("checked", true);
    pressKeyOn({ key: "ArrowUp" });
    expect(last).toHaveProperty("checked", true);
  });

  it("ticks nothing by an arrow from a radio without a name", () => {
    const [first, second] = buildControls(
      '<input type="radio"><input type="radio">',
    );
    first?.focus();
    pressKeyOn({ key: "ArrowDown" });
    expect(second).toHaveProperty("checked", false);
    expect(document.activeElement).toBe(first);
  });

  it("presses by Space as the key comes up, where it went down", () => {
    const [first, second] = buildControls(
      "<button>1</button><button>2</button>",
    );
    const heard: string[] = [];
    for (const button of [first, second]) {
      for (const type of ["keyup", "click"]) {
        button?.addEventListener(type, () =>
          heard.push(`${type} ${button.textContent}`),
        );
      }
    }
    first?.focus();
    pressKeyOn({ key: " " });
    expect(heard.splice(0)).toEqual(["keyup 1", "click 1"]);
    first?.addEventListener("keydown", () => second?.focus());
    pressKeyOn({ key: "Enter" });
    expect(heard.splice(0)).toEqual(["click 2", "keyup 2"]);
    first?.focus();
    pressKeyOn({ key: " " });
    expect(heard.splice(0)).toEqual(["keyup 2"]);
    second?.addEventListener("keyup", (event) => event.preventDefault());
    pressKeyOn({ key: " " });
    expect(heard).toEqual(["keyup 2"]);
  });

  it("ticks a box by Space, and not by Enter", () => {
    const [box] = buildControls('<input type="checkbox">');
    box?.focus();
    pressKeyOn({ key: "Enter" });
    expect(box).toHaveProperty("checked", false);
    pressKeyOn({ key: " " });
    expect(box).toHaveProperty("checked", true);
  });

  it("does nothing by Enter on what no browser presses", () => {
    const [edge] = buildControls('<div role="separator" tabindex="0"></div>');
    const click = vi.fn();
    edge?.addEventListener("click", click);
    edge?.focus();
    pressKeyOn({ key: "Enter" });
    expect(click).not.toHaveBeenCalled();
  });

  it("says Shift was held as it presses a button, and fails to leave the page", () => {
    const [button, link] = buildControls(
      '<button type="button">Save</button><a href="?page=2">Next</a>',
    );
    const click = vi.fn();
    button?.addEventListener("click", click);
    button?.focus();
    pressKeyOn({ key: "Enter", shift: true });
    expect(click.mock.lastCall?.at(0)).toHaveProperty("shiftKey", true);
    link?.focus();
    pressKeyOn({ key: " " });
    expect(() => pressKeyOn({ key: "Enter" })).toThrow('left for "?page=2"');
  });

  it("types a character where the focus is, and submits by Enter", () => {
    const [form, field] = buildControls('<form><input value="a"></form>');
    const submit = vi.fn((event: Event) => event.preventDefault());
    form?.addEventListener("submit", submit);
    field?.focus();
    pressKeyOn({ key: "b" });
    expect(field).toHaveProperty("value", "ab");
    pressKeyOn({ key: "c", modified: true });
    pressKeyOn({ key: "d", composing: true });
    pressKeyOn({ key: "Escape" });
    expect(field).toHaveProperty("value", "ab");
    pressKeyOn({ key: "Enter" });
    expect(submit).toHaveBeenCalledOnce();
  });

  it("presses a button by Enter and by Space, unless a handler keeps the key", () => {
    const [button] = buildControls("<button>Save</button>");
    const click = vi.fn();
    button?.addEventListener("click", click);
    button?.focus();
    pressKeyOn({ key: "Enter" });
    pressKeyOn({ key: " " });
    expect(click).toHaveBeenCalledTimes(2);
    button?.addEventListener("keydown", (event) => event.preventDefault());
    pressKeyOn({ key: "Enter" });
    expect(click).toHaveBeenCalledTimes(2);
  });

  it("presses the key where text runs the way it says", () => {
    const [field] = buildControls("<input>");
    const directions: string[] = [];
    field?.addEventListener("keydown", () => {
      directions.push(getComputedStyle(field).direction);
    });
    field?.focus();
    pressKeyOn({ key: "ArrowLeft", direction: "rtl" });
    pressKeyOn({ key: "ArrowLeft" });
    expect(directions).toEqual(["rtl", "ltr"]);
  });

  it("tells the handler what was held with the key", () => {
    const [field] = buildControls("<input>");
    const heard = vi.fn();
    field?.addEventListener("keydown", heard);
    field?.focus();
    pressKeyOn({ key: "c", modified: true, shift: true, composing: true });
    expect(heard.mock.lastCall?.at(0)).toMatchObject({
      key: "c",
      ctrlKey: true,
      shiftKey: true,
      isComposing: false,
      keyCode: 229,
    });
  });
});
