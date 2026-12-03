// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { FRAMES, PROFILE } from "../../../testing/fixtures.js";
import type { Moment } from "../moment/index.js";
import applyMoment from "./applyMoment.js";
import mergeProfile from "./mergeProfile.js";

let screen: HTMLElement;
const moment = (extra: Partial<Moment>): Moment => ({
  index: 0,
  progress: 0,
  time: 0,
  frame: "a",
  fade: 1,
  typing: [],
  sprites: [],
  effects: [],
  states: { visited: [] },
  strip: {
    code: "",
    name: "",
    count: "",
    say: "",
    pattern: "",
    patternOpacity: 0,
  },
  ...extra,
});

beforeEach(() => {
  document.body.innerHTML = `<div class="screen">${FRAMES.a?.html ?? ""}</div>`;
  screen = document.querySelector(".screen") as HTMLElement;
});

describe("applyMoment", () => {
  it("takes back everything it changed, so a frame that is not drawn afresh is as it was", () => {
    const profile = mergeProfile(PROFILE);
    const before = screen.innerHTML;
    const typed = (): string =>
      (screen.querySelector(".line") as HTMLInputElement).value;
    const applied = applyMoment(
      screen,
      moment({
        typing: [{ shown: 0.5, text: "abcd" }],
        effects: [
          { kind: "carry", aim: { on: ".row.focus" }, dx: -40, opacity: 0.5 },
          { kind: "roll", selector: ".list", dy: -60 },
        ],
        states: {
          hover: ".row",
          active: ".row.focus",
          focus: { line: true },
          visited: [],
        },
      }),
      profile,
    );
    expect(applied.typing).toBe(true);
    expect(applied.strokes).toBe("ab");
    expect(applied.line).toBe(screen.querySelector(".line"));
    // Words of the step's own go at the end of what the line holds.
    expect(typed()).toBe("Hello youab");
    expect(screen.querySelector(".mo-stuck")).not.toBeNull();
    expect(screen.querySelectorAll("[data-mo-hover]")).not.toHaveLength(0);
    expect(screen.innerHTML).not.toBe(before);
    applied.undo();
    expect(typed()).toBe("Hello you");
    expect(screen.innerHTML.replaceAll(' style=""', "")).toBe(
      before.replaceAll(' class=""', ""),
    );
  });
  it("types words, takes letters back, and types the frame's own words again, in order", () => {
    const profile = mergeProfile(PROFILE);
    const value = (): string =>
      (screen.querySelector(".line") as HTMLInputElement).value;
    const applied = applyMoment(
      screen,
      moment({
        typing: [
          { shown: 1, text: "abcd" },
          { shown: 1, erase: 1, key: "Backspace" },
          { shown: 1, key: "Escape" },
          { shown: 1, text: "x" },
          { shown: 1, erase: 9 },
        ],
      }),
      profile,
    );
    // "Hello you" + "abcd", less one, + "x", less nine.
    expect(value()).toBe("Hell");
    expect(applied.strokes).toBe("abcd⌫⎋x");
    expect(applied.typing).toBe(false);
    applied.undo();
    expect(value()).toBe("Hello you");
    applyMoment(
      screen,
      moment({ typing: [{ shown: 1, text: "abcd" }, { shown: 0.5 }] }),
      profile,
    );
    // Half of the frame's own nine letters, into an empty line, whatever was typed before.
    expect(value()).toBe("Hello");
  });
  it("outlines what keys go to while words arrive or a key is pressed, unless asked not to", () => {
    const profile = mergeProfile(PROFILE);
    const outlined = (): string[] =>
      Array.from(
        screen.querySelectorAll("[data-mo-outline]"),
        (element) => element.className,
      );
    const typing = moment({
      typing: [{ shown: 0.5, text: "ab" }],
      states: { focus: { line: true }, visited: [] },
    });
    const applied = applyMoment(screen, typing, profile);
    expect(outlined()).toEqual(["line"]);
    expect(applied.outlined).toEqual([screen.querySelector(".line")]);
    applied.undo();
    expect(outlined()).toEqual([]);
    applyMoment(screen, typing, profile, { keys: false }).undo();
    expect(outlined()).toEqual([]);
    // A key with nothing in focus that can hold it: the keys go to the line.
    applyMoment(
      screen,
      moment({
        sprites: [{ kind: "key", label: "Enter", down: true, opacity: 1 }],
        states: { focus: { on: ".head" }, visited: [] },
      }),
      profile,
    );
    expect(outlined()).toEqual(["line"]);
  });
  it("outlines what a click or a tap pressed only when asked to", () => {
    const profile = mergeProfile(PROFILE);
    const pressed = moment({ pressed: ".row.focus" });
    applyMoment(screen, pressed, profile).undo();
    expect(screen.querySelector("[data-mo-outline]")).toBeNull();
    applyMoment(screen, pressed, profile, { click: true });
    expect(screen.querySelector("[data-mo-outline]")?.className).toBe(
      "row focus",
    );
  });
  it("carries the whole frame when a slide aims at nothing in it", () => {
    applyMoment(
      screen,
      moment({ effects: [{ kind: "carry", aim: {}, dx: 12 }] }),
      mergeProfile({ slideTarget: (target) => target }),
    );
    expect(screen.style.transform).toBe("translateX(12px)");
  });
  it("leaves alone a mark the frame was drawn with, when it takes its own back", () => {
    screen.querySelector(".row")?.setAttribute("data-mo-hover", "");
    const applied = applyMoment(
      screen,
      moment({ states: { hover: ".row", visited: [] } }),
      mergeProfile(PROFILE),
    );
    applied.undo();
    expect(screen.querySelector(".row")?.hasAttribute("data-mo-hover")).toBe(
      true,
    );
    expect(screen.querySelector(".list")?.hasAttribute("data-mo-hover")).toBe(
      false,
    );
  });
  it("takes back what the page did on a scroll, when the page says how", () => {
    const profile = mergeProfile({
      ...PROFILE,
      onScroll: (rolled) => {
        rolled.classList.add("scrolled");
        return () => rolled.classList.remove("scrolled");
      },
    });
    const applied = applyMoment(
      screen,
      moment({ effects: [{ kind: "roll", selector: ".list", dy: 40 }] }),
      profile,
    );
    expect(screen.classList.contains("scrolled")).toBe(true);
    applied.undo();
    expect(screen.classList.contains("scrolled")).toBe(false);
  });
  it("says no words are arriving once they are all there, or when the frame has no line", () => {
    const profile = mergeProfile(PROFILE);
    expect(
      applyMoment(screen, moment({ typing: [{ shown: 1 }] }), profile).typing,
    ).toBe(false);
    screen.innerHTML = "<p>Nothing</p>";
    expect(
      applyMoment(screen, moment({ typing: [{ shown: 0.5 }] }), profile).typing,
    ).toBe(false);
  });
});
