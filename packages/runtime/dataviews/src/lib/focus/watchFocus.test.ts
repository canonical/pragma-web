// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeClock } from "../../../testing/index.js";
import { PRESS_LANDING_MS } from "./constants.js";
import type { WatchFocusOptions } from "./types.js";
import watchFocus from "./watchFocus.js";

const find = (name: string): HTMLElement => {
  const button = [...document.querySelectorAll("button")].find(
    ({ textContent }) => textContent === name,
  );
  if (button === undefined) throw new Error(`no button "${name}"`);
  return button;
};

const mount = (options?: WatchFocusOptions) => {
  document.body.innerHTML = `
    <section>
      <button data-control="one">One</button>
      <span data-control="two"><button>Two</button></span>
      <button>Unnamed</button>
      <div data-control="host"></div>
    </section>
    <button>Outside</button>`;
  const part = document.querySelector("section");
  const host = part?.querySelector("div");
  if (!part || !host) throw new Error("the page holds a part with a host");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <button data-control="three">Three</button>
    <button data-control="four">Four</button>`;
  const told: string[] = [];
  const stop = watchFocus(
    part,
    {
      arrive: (id) => {
        told.push(id);
      },
      leave: () => {
        told.push("left");
      },
    },
    options,
  );
  return { part, stop, told, inner: [...root.querySelectorAll("button")] };
};

const press = (target: Element): void => {
  target.dispatchEvent(new Event("pointerdown", { bubbles: true }));
};

beforeEach(() => {
  installFakeClock();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe("watchFocus", () => {
  it("tells each control focus arrives on, and when it leaves the part", () => {
    const { told } = mount();
    find("One").focus();
    find("Two").focus();
    find("Unnamed").focus();
    find("Outside").focus();
    expect(told).toEqual(["one", "two", "left"]);
  });

  it("looks a task later where focus went when it went nowhere", () => {
    const { told } = mount();
    find("One").focus();
    // The window lost focus: the document keeps the control.
    find("One").dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(told).toEqual(["one"]);
    vi.runAllTimers();
    expect(told).toEqual(["one", "one"]);
    find("One").blur();
    vi.runAllTimers();
    expect(told.at(-1)).toBe("left");
  });

  it.each(["pointerup", "pointercancel", "contextmenu"])(
    "waits for %s before telling what a press moved",
    (end) => {
      const { told } = mount();
      find("One").focus();
      press(find("Two"));
      find("Two").focus();
      expect(told).toEqual(["one"]);
      document.dispatchEvent(new Event(end));
      vi.runAllTimers();
      expect(told).toEqual(["one", "two"]);
      press(find("Two"));
      find("Outside").focus();
      expect(told).toHaveLength(2);
      document.dispatchEvent(new Event(end));
      vi.runAllTimers();
      expect(told.at(-1)).toBe("left");
    },
  );

  it("tells what a press moved before the next key, though no task ran", () => {
    const { told } = mount();
    press(find("One"));
    find("One").focus();
    document.dispatchEvent(new Event("keydown"));
    // The pointer is still down.
    expect(told).toEqual([]);
    document.dispatchEvent(new Event("pointerup"));
    find("One").dispatchEvent(new Event("keydown", { bubbles: true }));
    find("Two").focus();
    expect(told).toEqual(["one", "two"]);
    vi.runAllTimers();
    expect(told).toEqual(["one", "two"]);
  });

  it("waits for a click past the first tasks after a press, as a touch needs", () => {
    const { told } = mount();
    press(find("One"));
    find("One").focus();
    document.dispatchEvent(new Event("pointerup"));
    vi.advanceTimersByTime(PRESS_LANDING_MS - 1);
    expect(told).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(told).toEqual(["one"]);
  });

  it("tells a task after the click, which can move focus after its event", () => {
    const { told } = mount();
    press(find("One"));
    find("One").focus();
    document.dispatchEvent(new Event("pointerup"));
    vi.advanceTimersByTime(PRESS_LANDING_MS / 2);
    find("One").click();
    find("Two").focus();
    expect(told).toEqual([]);
    vi.advanceTimersByTime(0);
    expect(told).toEqual(["two"]);
    vi.runAllTimers();
    expect(told).toEqual(["two"]);
  });

  it("hears a press end though a control stops the event", () => {
    const { told } = mount();
    find("One").addEventListener("pointerup", (event) => {
      event.stopPropagation();
    });
    press(find("One"));
    find("One").focus();
    find("One").dispatchEvent(new Event("pointerup", { bubbles: true }));
    vi.runAllTimers();
    expect(told).toEqual(["one"]);
  });

  it("follows focus that was in a shadow root before the watch began", () => {
    const { inner, part, stop } = mount();
    inner.at(0)?.focus();
    stop();
    const told: string[] = [];
    watchFocus(part, {
      arrive: (id) => {
        told.push(id);
      },
      leave: () => {},
    });
    expect(told).toEqual([]);
    inner.at(1)?.focus();
    expect(told).toEqual(["four"]);
  });

  it("waits for a second press begun before the first was told", () => {
    const { told } = mount();
    press(find("One"));
    find("One").focus();
    document.dispatchEvent(new Event("pointerup"));
    press(find("Two"));
    vi.runAllTimers();
    expect(told).toEqual([]);
    find("Two").focus();
    document.dispatchEvent(new Event("pointerup"));
    vi.runAllTimers();
    expect(told).toEqual(["two"]);
  });

  it("tells each move at once where asked, in a press too", () => {
    const { told } = mount({ atOnce: true });
    find("One").focus();
    press(find("Two"));
    find("Two").focus();
    expect(told).toEqual(["one", "two"]);
    // On none of the part's controls, though still in the part.
    find("Unnamed").focus();
    expect(told).toEqual(["one", "two", "left"]);
    find("Two").focus();
    find("Two").blur();
    expect(told.slice(3)).toEqual(["two", "left"]);
    find("Two").focus();
    find("Outside").focus();
    expect(told.slice(5)).toEqual(["two", "left"]);
  });

  it("tells no leaving as the window loses focus, though each is told at once", () => {
    const { inner, told } = mount({ atOnce: true });
    find("One").focus();
    // The document keeps the control.
    find("One").dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(told).toEqual(["one"]);
    inner.at(0)?.focus();
    inner.at(0)?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(told).toEqual(["one", "three"]);
  });

  it("leaves a part that is a control itself only as a whole", () => {
    const { part, told } = mount({ atOnce: true });
    part.setAttribute("data-control", "group");
    find("One").focus();
    find("Unnamed").focus();
    find("Two").focus();
    expect(told).toEqual(["one", "group", "two"]);
    find("Outside").focus();
    expect(told.at(-1)).toBe("left");
  });

  it("tells a move once, however many roots are around it", () => {
    const { inner, told } = mount();
    inner.at(0)?.focus();
    find("One").focus();
    inner.at(1)?.focus();
    find("Outside").focus();
    expect(told).toEqual(["three", "one", "four", "left"]);
  });

  it("hears moves within a shadow root, which leave it for nobody", () => {
    const { inner, told } = mount();
    for (const button of inner) button.focus();
    inner.at(0)?.focus();
    expect(new Set(told)).toEqual(new Set(["three", "four"]));
    expect(told.at(-1)).toBe("three");
    find("Outside").focus();
    expect(told.at(-1)).toBe("left");
  });

  it("tells nothing once stopped, not even what a press held", () => {
    const { stop, told } = mount();
    find("One").focus();
    press(find("One"));
    stop();
    document.dispatchEvent(new Event("pointerup"));
    vi.runAllTimers();
    find("Two").focus();
    expect(told).toEqual(["one"]);
  });
});
