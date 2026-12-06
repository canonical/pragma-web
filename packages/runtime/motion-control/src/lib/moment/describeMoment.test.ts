import { describe, expect, it } from "vitest";
import type { Scene, Step } from "../cast/index.js";
import { buildTimeline } from "../timeline/index.js";
import describeMoment from "./describeMoment.js";
import type { Aim, MomentContext, Sprite } from "./types.js";

// A layer of 400 by 800. Every named element is 200 wide and 100 high with its corner at (100, 300); the screen
// fills the layer.
const measure = (aim: Aim, fallback: [number, number] = [0.5, 0.5]) => {
  const [fx, fy] = aim.at ?? fallback;
  const box = aim.on
    ? { left: 100, top: 300, width: 200, height: 100 }
    : { left: 0, top: 0, width: 400, height: 800 };
  return {
    x: box.left + box.width * fx,
    y: box.top + box.height * fy,
    width: 400,
    height: 800,
  };
};
const context = (steps: Step[], rightToLeft = false): MomentContext => {
  const scene: Scene = { id: "s", title: "S", steps };
  return {
    timeline: buildTimeline(scene, () => "Hello you"),
    measure,
    rightToLeft,
    label: (name) => ({ code: name.toUpperCase(), name: `${name} · rest` }),
    scroll: { touch: ".touch", wheel: ".wheel" },
  };
};
const at = (steps: Step[], index: number, progress: number) =>
  describeMoment(index, progress, context(steps));
const kinds = (sprites: Sprite[]): string[] =>
  sprites.map((sprite) => sprite.kind);
const FRAME: Step = { frame: "a", hold: 1000, say: "At rest." };

describe("describeMoment", () => {
  it("says which step and which frame, and when", () => {
    const moment = at([FRAME, { do: "tap", on: ".row", ms: 400 }], 1, 0.5);
    expect(moment).toMatchObject({
      index: 1,
      progress: 0.5,
      time: 1200,
      frame: "a",
      fade: 1,
    });
  });
  it("brings a frame to full strength just after a cut", () => {
    expect(at([FRAME], 0, 0).fade).toBe(0.55);
    expect(at([FRAME], 0, 0.08).fade).toBeCloseTo(0.775);
    expect(at([FRAME], 0, 0.5).fade).toBe(1);
  });
  it("brings in at full strength a frame that comes without the cut, and leaves the others as they were", () => {
    const steps: Step[] = [FRAME, { frame: "b", hold: 1000, cut: "none" }];
    expect(at(steps, 1, 0).fade).toBe(1);
    expect(at(steps, 0, 0).fade).toBe(0.55);
  });

  describe("under reduced motion", () => {
    const still = (steps: Step[], index: number, progress: number) =>
      describeMoment(index, progress, { ...context(steps), reduced: true });
    it("cuts to every frame at full strength, with its words typed whole", () => {
      const steps: Step[] = [{ frame: "a", type: true, hold: 600 }];
      expect(still(steps, 0, 0)).toMatchObject({
        fade: 1,
        typing: [{ shown: 1 }],
      });
    });
    it("shows what a step does as it ends, from its first moment, and keeps the time as it is", () => {
      const steps: Step[] = [
        FRAME,
        { do: "drag", dy: 50, move: ".own", ms: 1000 },
        { do: "type", text: "abc" },
      ];
      const early = still(steps, 1, 0.1);
      expect(early.effects).toEqual([
        { kind: "roll", selector: ".own", dy: 50 },
      ]);
      expect(early.time).toBe(1100);
      expect(early.progress).toBe(0.1);
      expect(still(steps, 1, 0.1).sprites).toEqual(
        still(steps, 1, 0.9).sprites,
      );
      expect(still(steps, 2, 0).typing).toEqual([{ shown: 1, text: "abc" }]);
    });
    it("stands the symbol still where it acts: a finger down with its ring, a pointer at its target, a key down", () => {
      const steps: Step[] = [
        FRAME,
        { do: "tap", on: ".row" },
        { do: "click", on: ".row" },
        { do: "key", k: "Enter" },
      ];
      const tap = still(steps, 1, 0);
      expect(kinds(tap.sprites)).toEqual(["touch", "ring"]);
      expect(tap.sprites[0]).toMatchObject({ x: 200, y: 350, down: true });
      expect(tap.pressed).toBe(".row");
      const click = still(steps, 2, 0);
      expect(click.sprites[0]).toEqual({ kind: "pointer", x: 200, y: 350 });
      expect(kinds(click.sprites)).toEqual(["pointer", "ring"]);
      expect(still(steps, 3, 0).sprites[1]).toEqual({
        kind: "key",
        label: "Enter",
        down: true,
        opacity: 1,
      });
    });
  });

  describe("by touch", () => {
    it("draws a tap as a finger that arrives, goes down, and rings", () => {
      const steps: Step[] = [FRAME, { do: "tap", on: ".row" }];
      const early = at(steps, 1, 0.15).sprites;
      expect(early).toEqual([
        {
          kind: "touch",
          x: 200,
          y: 350,
          down: false,
          opacity: 0.5,
          scale: 1.25,
        },
      ]);
      const pressed = at(steps, 1, 0.6).sprites;
      expect(kinds(pressed)).toEqual(["touch", "ring"]);
      expect(pressed[0]).toMatchObject({ down: true, opacity: 1, scale: 1 });
      expect(pressed[1]).toMatchObject({ small: false, x: 200, y: 350 });
    });
    it("draws a hold as a finger that stays while its ring fills", () => {
      const [finger] = at([FRAME, { do: "hold", on: ".row" }], 1, 0.9).sprites;
      expect(finger).toEqual({
        kind: "touch",
        x: 200,
        y: 350,
        down: true,
        arc: 100,
      });
    });
    it("draws a slide as a finger with its trail, and carries what it is on", () => {
      const steps: Step[] = [
        FRAME,
        { do: "slide", on: ".row", at: [0.5, 0.5] },
      ];
      const moment = at(steps, 1, 0.82);
      // Towards the start: from 74% of the width to 48%.
      expect(moment.sprites).toEqual([
        {
          kind: "tail",
          x: 192,
          y: 350,
          length: 104,
          vertical: false,
          reverse: false,
        },
        { kind: "touch", x: 192, y: 350, down: true, opacity: 1 },
      ]);
      expect(moment.effects).toEqual([
        {
          kind: "carry",
          aim: { on: ".row", at: [0.5, 0.5] },
          dx: expect.closeTo(-88.4),
        },
      ]);
    });
    it("slides the other way towards the end, or where text runs from right to left, and fades what a deep slide carries", () => {
      const steps: Step[] = [
        FRAME,
        { do: "slide", on: ".row", to: "end", depth: "deep" },
      ];
      const moment = at(steps, 1, 0.82);
      expect(moment.sprites[0]).toMatchObject({
        x: 104,
        length: 256,
        reverse: true,
      });
      expect(moment.effects[0]).toMatchObject({ dx: 217.6, opacity: 0.4 });
      const mirrored = describeMoment(1, 0.82, context(steps, true));
      expect(mirrored.sprites[0]).toMatchObject({ reverse: false });
      const deepStart: Step[] = [FRAME, { do: "slide", depth: "deep" }];
      expect(at(deepStart, 1, 0.82).sprites[1]).toMatchObject({ x: 40 });
      const shortEnd: Step[] = [FRAME, { do: "slide", to: "end" }];
      expect(at(shortEnd, 1, 0.82).sprites[1]).toMatchObject({ x: 208 });
    });
    it("draws a scroll by touch as a finger with its trail, and rolls the content", () => {
      const up = at([FRAME, { do: "drag" }], 1, 0.88);
      expect(up.sprites).toEqual([
        {
          kind: "tail",
          x: 240,
          y: expect.closeTo(300),
          length: 140,
          vertical: true,
          reverse: false,
        },
        {
          kind: "touch",
          x: 240,
          y: expect.closeTo(300),
          down: true,
          opacity: 1,
        },
      ]);
      expect(up.effects).toEqual([
        { kind: "roll", selector: ".touch", dy: -140 },
      ]);
      const down = at([FRAME, { do: "drag", dy: 50, move: ".own" }], 1, 0.88);
      expect(down.sprites[0]).toMatchObject({
        y: expect.closeTo(440),
        length: 50,
        reverse: true,
      });
      expect(down.effects).toEqual([
        { kind: "roll", selector: ".own", dy: 50 },
      ]);
    });
    it("draws a key as a keycap that goes down and comes up", () => {
      const steps: Step[] = [FRAME, { do: "key", k: "Enter" }, { do: "key" }];
      expect(at(steps, 1, 0.45).sprites).toEqual([
        { kind: "key", label: "Enter", down: true, opacity: 1 },
        {
          kind: "keys",
          caps: [{ label: "Enter", down: true, opacity: 1 }],
        },
      ]);
      expect(at(steps, 2, 0.95).sprites[0]).toMatchObject({
        label: "",
        down: false,
      });
    });
    it("draws nothing for a wait", () => {
      const moment = at([FRAME, { do: "wait" }], 1, 0.5);
      expect(moment.sprites).toEqual([]);
      expect(moment.effects).toEqual([]);
    });
  });

  describe("with a mouse", () => {
    const steps: Step[] = [
      FRAME,
      { do: "move", on: ".row" },
      { do: "click", on: ".row", at: [1, 1] },
      { do: "wheel" },
      { do: "wheel", on: ".list", dy: 60, move: ".own" },
      { frame: "b", hold: 500 },
    ];
    it("shows no pointer until a step uses the mouse", () => {
      expect(at(steps, 0, 0.5).sprites).toEqual([]);
    });
    it("moves the pointer from a corner of the screen to what the step aims at", () => {
      expect(at(steps, 1, 0).sprites).toEqual([
        { kind: "pointer", x: 320, y: 704 },
      ]);
      expect(at(steps, 1, 1).sprites).toEqual([
        { kind: "pointer", x: 200, y: 350 },
      ]);
    });
    it("clicks by moving there first, then ringing at the tip", () => {
      expect(kinds(at(steps, 2, 0.3).sprites)).toEqual(["pointer"]);
      const pressed = at(steps, 2, 0.8).sprites;
      expect(pressed[0]).toEqual({ kind: "pointer", x: 300, y: 400 });
      expect(pressed[1]).toMatchObject({
        kind: "ring",
        small: true,
        x: 300,
        y: 400,
      });
    });
    it("turns the wheel where the pointer rests, or over what the step names, and rolls the content", () => {
      const resting = at(steps, 3, 0.9);
      expect(resting.sprites[0]).toEqual({ kind: "pointer", x: 300, y: 400 });
      expect(resting.sprites[1]).toMatchObject({
        kind: "wheel",
        x: 324,
        y: 414,
      });
      expect(resting.effects).toEqual([
        { kind: "roll", selector: ".wheel", dy: -140 },
      ]);
      const named = at(steps, 4, 0.9);
      expect(named.sprites[0]).toEqual({ kind: "pointer", x: 190, y: 350 });
      expect(named.effects).toEqual([
        { kind: "roll", selector: ".own", dy: 60 },
      ]);
      const turnUp = (resting.sprites[1] as { turn: number }).turn;
      const turnDown = (named.sprites[1] as { turn: number }).turn;
      expect(turnUp).toBeCloseTo(-turnDown);
    });
    it("leaves the pointer where the last step took it, in the frames that follow", () => {
      // The wheel was turned over the middle of what it named, and that is where the pointer rests.
      expect(at(steps, 5, 0.5).sprites).toEqual([
        { kind: "pointer", x: 200, y: 350 },
      ]);
    });
  });

  describe("typing", () => {
    it("types a frame's own words as the frame arrives, then holds them", () => {
      const steps: Step[] = [
        { frame: "a", type: true, hold: 600 },
        { do: "wait" },
      ];
      expect(at(steps, 0, 0).typing).toEqual([{ shown: 0 }]);
      expect(at(steps, 0, 1).typing).toEqual([{ shown: 1 }]);
      expect(at(steps, 1, 0.5).typing).toEqual([{ shown: 1 }]);
    });
    it("keeps what steps typed, and takes back a letter for Backspace, until the next frame", () => {
      const steps: Step[] = [
        FRAME,
        { do: "type", text: "abc" },
        { do: "key", k: "Backspace" },
        { do: "key", k: "Escape" },
        { do: "type" },
        { do: "key" },
        { do: "wait" },
        { frame: "b", hold: 500 },
      ];
      expect(at(steps, 2, 0.3).typing).toEqual([{ shown: 1, text: "abc" }]);
      // While Backspace is pressed, its letter goes; the key itself is the one in view, not yet history.
      expect(at(steps, 2, 0.6).typing).toEqual([
        { shown: 1, text: "abc" },
        { shown: 1, erase: 1 },
      ]);
      expect(at(steps, 3, 0.6).typing).toEqual([
        { shown: 1, text: "abc" },
        { shown: 1, erase: 1, key: "Backspace" },
      ]);
      expect(at(steps, 4, 0.5).typing).toEqual([
        { shown: 1, text: "abc" },
        { shown: 1, erase: 1, key: "Backspace" },
        { shown: 1, key: "Escape" },
        { shown: 0.5 },
      ]);
      expect(at(steps, 5, 0.5).typing).toEqual([
        { shown: 1, text: "abc" },
        { shown: 1, erase: 1, key: "Backspace" },
        { shown: 1, key: "Escape" },
        { shown: 1 },
      ]);
      expect(at(steps, 6, 0.5).typing.at(-1)).toEqual({ shown: 1, key: "" });
      expect(at(steps, 7, 0.5).typing).toEqual([]);
    });
    it("types a step's words as the step goes, its own or the frame's", () => {
      const steps: Step[] = [
        FRAME,
        { do: "type", text: "abc" },
        { do: "type" },
      ];
      expect(at(steps, 1, 0.5).typing).toEqual([{ shown: 0.5, text: "abc" }]);
      expect(at(steps, 2, 0.25).typing).toEqual([
        { shown: 1, text: "abc" },
        { shown: 0.25 },
      ]);
    });
  });

  describe("the panel", () => {
    const steps: Step[] = [
      FRAME,
      { do: "tap", on: ".row", chapter: "Touch", say: "A tap." },
      { frame: "b", hold: 1000 },
      { do: "wait" },
    ];
    it("names the frame in view by its code and its name", () => {
      expect(at(steps, 2, 0.5).strip).toMatchObject({
        code: "B",
        name: "b · rest",
      });
    });
    it("counts the steps until a chapter opens, then names the chapter", () => {
      expect(at(steps, 0, 0).strip.count).toBe("01 / 04");
      expect(at(steps, 2, 0).strip.count).toBe("Touch");
    });
    it("keeps the last caption said", () => {
      expect(at(steps, 0, 0).strip.say).toBe("At rest.");
      expect(at(steps, 3, 0).strip.say).toBe("A tap.");
    });
    it("names an interaction while it happens, then lets the name fade once its frame has come", () => {
      expect(at(steps, 0, 0.5).strip).toMatchObject({
        pattern: "",
        patternOpacity: 0,
      });
      expect(at(steps, 1, 0.5).strip).toMatchObject({
        pattern: "Tap",
        patternOpacity: 1,
      });
      expect(at(steps, 2, 0.175).strip).toMatchObject({
        pattern: "Tap",
        patternOpacity: 0.5,
      });
      expect(at(steps, 3, 0.5).strip).toMatchObject({
        pattern: "",
        patternOpacity: 0,
      });
    });
  });

  it("says what a click or a tap has pressed, from the press to the end of the step", () => {
    const steps: Step[] = [
      FRAME,
      { do: "click", on: ".go" },
      { do: "tap", on: ".row" },
      { do: "tap" },
      { do: "move", on: ".row" },
    ];
    expect(at(steps, 1, 0.5).pressed).toBeUndefined();
    expect(at(steps, 1, 0.95).pressed).toBe(".go");
    expect(at(steps, 2, 0.2).pressed).toBeUndefined();
    expect(at(steps, 2, 0.95).pressed).toBe(".row");
    expect(at(steps, 3, 0.95).pressed).toBeUndefined();
    expect(at(steps, 4, 0.95).pressed).toBeUndefined();
  });
  it("says what is hovered, pressed and focused", () => {
    const steps: Step[] = [FRAME, { do: "click", on: ".go" }];
    expect(at(steps, 1, 0.7).states).toEqual({
      hover: ".go",
      active: ".go",
      focus: { on: ".go" },
      visited: [".go"],
    });
  });
});
