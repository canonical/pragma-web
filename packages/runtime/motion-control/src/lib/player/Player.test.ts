// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FRAMES,
  MOUSE_SCENE,
  PROFILE,
  TOUCH_SCENE,
} from "../../../testing/fixtures.js";
import type { Scene } from "../cast/index.js";
import mergeProfile from "./mergeProfile.js";
import Player from "./Player.js";
import recordGif from "./recordGif.js";
import saveFile from "./saveFile.js";

// The recording draws to a canvas and the save presses a link, neither of which the test browser has. Each is
// tested in its own file; here they are stood in for, to see what the player asks of them.
vi.mock("./recordGif.js", () => ({ default: vi.fn() }));
vi.mock("./saveFile.js", () => ({ default: vi.fn() }));

const settle = vi.fn();
const onScroll = vi.fn();
const profile = mergeProfile({ ...PROFILE, settle, onScroll });
let into: HTMLElement;

const make = (scene: Scene = TOUCH_SCENE): Player =>
  new Player(scene, into, { frames: FRAMES, profile });
const find = (player: Player, selector: string): HTMLElement =>
  player.root.querySelector(selector) as HTMLElement;
const all = (player: Player, selector: string): HTMLElement[] =>
  Array.from(player.root.querySelectorAll<HTMLElement>(selector));
const line = (player: Player): HTMLInputElement =>
  find(player, ".mo-screen .line") as HTMLInputElement;
const stepOf = (scene: Scene, kind: string, nth = 0): number =>
  scene.steps
    .flatMap((step, index) => ("do" in step && step.do === kind ? [index] : []))
    .at(nth) ?? -1;

beforeEach(() => {
  document.body.innerHTML = '<div id="out"></div>';
  into = document.getElementById("out") as HTMLElement;
  settle.mockClear();
  onScroll.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("Player", () => {
  describe("constructor", () => {
    it("puts a figure on the page, named after the scene", () => {
      const player = make();
      expect(into.firstElementChild).toBe(player.root);
      expect(player.root.id).toBe("touch");
      expect(player.root.className).toBe(
        "motion-figure mo-phone mo-clip mo-title-above",
      );
      expect(find(player, ".mo-shell-phone").parentElement?.className).toBe(
        "mo-stage",
      );
      expect(find(player, ".mo-shell-phone .mo-screen")).toBe(player.screen);
      expect(
        find(player, ".mo-stage .mo-layer").parentElement?.style.position,
      ).toBe("relative");
    });
    it("uses the scene's shell, and a phone's when the shell is unknown", () => {
      expect(find(make(MOUSE_SCENE), ".mo-shell-wide")).not.toBeNull();
      expect(make(MOUSE_SCENE).root.className).toBe(
        "motion-figure mo-wide mo-title-above",
      );
      expect(
        find(
          make({ ...MOUSE_SCENE, id: "tv", device: "tv" }),
          ".mo-shell-phone",
        ),
      ).not.toBeNull();
    });
    it("measures every step, counting the letters a frame types", () => {
      const player = make();
      expect(player.durations.at(0)).toBe(1000);
      expect(player.durations.at(7)).toBeCloseTo(600 + (9 * 1000) / 14);
      expect(player.durations.at(stepOf(TOUCH_SCENE, "type", 0))).toBe(400);
      expect(player.durations.at(stepOf(TOUCH_SCENE, "type", 1))).toBeCloseTo(
        (9 * 1000) / 14,
      );
      expect(player.total).toBe(
        player.durations.reduce((sum, ms) => sum + ms, 0),
      );
    });
    it("can put the title, the frame in view, the caption and the controls in one panel, on one grid", () => {
      const player = new Player(TOUCH_SCENE, into, {
        frames: FRAMES,
        profile,
        title: "below",
      });
      const panel = find(player, "figcaption.mo-meta");
      expect(player.root.lastElementChild).toBe(panel);
      const rows = Array.from(panel.children)
        .filter((cell) => !cell.classList.contains("mo-rule"))
        .map((cell) => cell.className);
      expect(rows).toEqual([
        "mo-kind",
        "mo-head",
        "mo-opt",
        "mo-code",
        "mo-frame",
        "mo-count",
        "mo-say",
        "mo-nav",
        "mo-tl",
        "mo-read",
      ]);
      expect(
        Array.from(find(player, ".mo-nav").children).map((button) =>
          button.getAttribute("aria-label"),
        ),
      ).toEqual(["Previous frame", "Play", "Next frame"]);
      expect(panel.querySelectorAll(".mo-rule")).toHaveLength(2);
    });
    it("marks what a page asked not to show, and leaves every part in place for the scene to play", () => {
      const player = new Player(TOUCH_SCENE, into, {
        frames: FRAMES,
        profile,
        show: {
          title: false,
          caption: { code: false },
          timeline: { time: false },
        },
      });
      expect(Array.from(player.root.classList).slice(-3)).toEqual([
        "mo-no-title",
        "mo-no-code",
        "mo-no-time",
      ]);
      player.pose(1, 0.5);
      expect(find(player, ".mo-code").textContent).toBe("A1");
    });
    it("puts the title in a bar over the screen, with the menu at its end", () => {
      const player = make();
      const cells = (parent: Element): string[] =>
        Array.from(parent.children)
          .filter((cell) => !cell.classList.contains("mo-rule"))
          .map((cell) => cell.className);
      expect(player.root.classList.contains("mo-title-above")).toBe(true);
      const bar = player.root.firstElementChild as HTMLElement;
      expect(bar.className).toBe("mo-meta mo-top");
      expect(cells(bar)).toEqual(["mo-kind", "mo-head", "mo-opt"]);
      expect(bar.nextElementSibling?.className).toBe("mo-stage");
      const panel = find(player, "figcaption.mo-meta");
      expect(player.root.lastElementChild).toBe(panel);
      expect(cells(panel)).toEqual([
        "mo-code",
        "mo-frame",
        "mo-count",
        "mo-say",
        "mo-nav",
        "mo-tl",
        "mo-read",
      ]);
      expect(panel.querySelectorAll(".mo-rule")).toHaveLength(1);
      expect(find(player, ".mo-title").textContent).toBe("By touch");
      expect(find(player, ".mo-time").textContent).toBe("0.0 s");
    });
    it("heads the panel with what it is, its title as a link to itself, and what it is about", () => {
      const clip = make();
      expect(find(clip, ".mo-kind").textContent).toBe("Clip");
      expect(find(clip, ".mo-title").textContent).toBe("By touch");
      expect(find(clip, ".mo-title").getAttribute("href")).toBe("#touch");
      expect(find(clip, ".mo-about").textContent).toBe(
        " · journey: first list",
      );
      const scene = make(MOUSE_SCENE);
      expect(find(scene, ".mo-kind").textContent).toBe("Scene");
      expect(find(scene, ".mo-about").textContent).toBe("");
    });
    it("cuts the bar into one part per step, with a mark where a chapter opens", () => {
      const player = make();
      const parts = all(player, ".mo-seg");
      expect(parts).toHaveLength(TOUCH_SCENE.steps.length);
      expect(parts.map((part) => part.classList.contains("mo-ch"))).toEqual(
        TOUCH_SCENE.steps.map((step) => !!step.chapter),
      );
      expect(parts.at(0)?.title).toBe("a");
      expect(parts.at(1)?.title).toBe("Tap");
      expect(parts.at(0)?.style.flexGrow).toBe("1000");
    });
    it("shows the first frame at once", () => {
      const player = make();
      expect(player.at).toBe(0);
      expect(player.screen.querySelector(".head")?.textContent).toBe("Group");
      expect(settle).toHaveBeenCalledWith(player.screen);
    });
    it("refuses a scene that has no steps or does not start on a frame", () => {
      expect(() => make({ id: "empty", title: "Empty", steps: [] })).toThrow(
        "motion: scene empty must start with a step that shows a frame.",
      );
      expect(() =>
        make({ id: "odd", title: "Odd", steps: [{ do: "wait" }] }),
      ).toThrow("scene odd must start");
    });
  });

  describe("prepare", () => {
    const defer = (): Player =>
      new Player(TOUCH_SCENE, into, {
        frames: FRAMES,
        profile,
        deferred: true,
      });
    it("draws the frames as the player is made, unless it is deferred", () => {
      expect(make().prepared).toBe(true);
      const player = defer();
      expect(player.prepared).toBe(false);
      expect(player.screen.style.height).toBe("");
      expect(line(player)).not.toBeNull();
      expect(find(player, ".mo-say").textContent).toBe("");
    });
    it("draws a deferred player's frames once, when prepared or first shown", () => {
      const prepared = defer();
      const fit = vi.spyOn(prepared, "fit");
      prepared.prepare();
      prepared.prepare();
      expect(fit).toHaveBeenCalledOnce();
      expect(find(prepared, ".mo-say").textContent).not.toBe("");
      const posed = defer();
      posed.pose(1, 0.5);
      expect(posed).toMatchObject({ prepared: true, at: 1 });
    });
  });

  describe("fit", () => {
    it("gives the screen the height of its tallest frame, skipping frames that do not exist", () => {
      const player = make();
      const heights = [120, 80, 300];
      Object.defineProperty(player.screen, "offsetHeight", {
        get: () => heights.shift() ?? 0,
      });
      player.fit();
      expect(player.screen.style.height).toBe("300px");
    });
  });

  describe("pose", () => {
    it("brings a frame in from part strength to full strength", () => {
      const player = make();
      player.pose(0, 0);
      expect(player.screen.style.opacity).toBe("0.55");
      player.pose(0, 0.5);
      expect(player.screen.style.opacity).toBe("1");
    });
    it("fills the bar up to the moment in view", () => {
      const player = make();
      player.pose(1, 0.5);
      expect(
        all(player, ".mo-seg > i")
          .slice(0, 3)
          .map((bar) => bar.style.width),
      ).toEqual(["100%", "50%", "0%"]);
    });
    it("names the frame in the strip, with its code, the step count and the caption", () => {
      const player = make();
      player.pose(0, 1);
      expect(find(player, ".mo-code").textContent).toBe("A1");
      expect(find(player, ".mo-name").textContent).toBe("a · rest");
      expect(find(player, ".mo-count").textContent).toBe("01 / 14");
      expect(find(player, ".mo-say").textContent).toBe("At rest.");
      expect(find(player, ".mo-pat").textContent).toBe("");
      expect(find(player, ".mo-pat").style.opacity).toBe("0");
    });
    it("names the chapter in view in place of the count, and keeps the last caption", () => {
      const player = make();
      player.pose(2, 0.5);
      expect(find(player, ".mo-count").textContent).toBe("Touch");
      expect(find(player, ".mo-say").textContent).toBe("A tap.");
      player.pose(8, 0.5);
      expect(find(player, ".mo-count").textContent).toBe("Keys");
    });
    it("says so when a frame is flagged as later, and marks the screen", () => {
      const player = make();
      player.pose(13, 1);
      expect(find(player, ".mo-name").textContent).toBe(
        "b · not in the first version",
      );
      expect(player.screen.classList.contains("later")).toBe(true);
      player.pose(0, 1);
      expect(player.screen.classList.contains("later")).toBe(false);
    });
    it("says so when a frame does not exist", () => {
      const player = make();
      player.pose(12, 1);
      expect(player.screen.textContent).toBe("No frame named nope.");
      expect(find(player, ".mo-name").textContent).toBe("nope");
      expect(find(player, ".mo-code").textContent).toBe("");
    });
    it("names the interaction while it happens, then lets the name fade over the frame that follows", () => {
      const player = make(MOUSE_SCENE);
      const click = stepOf(MOUSE_SCENE, "wheel", 2);
      player.pose(click, 0.5);
      expect(find(player, ".mo-pat").textContent).toBe("Wheel");
      expect(find(player, ".mo-pat").style.opacity).toBe("1");
      player.pose(click + 1, 0);
      expect(find(player, ".mo-pat").textContent).toBe("Wheel");
      expect(find(player, ".mo-pat").style.opacity).toBe("1");
      player.pose(click + 1, 1);
      expect(find(player, ".mo-pat").style.opacity).toBe("0");
    });
    it("draws nothing for a wait", () => {
      const player = make();
      player.pose(stepOf(TOUCH_SCENE, "wait"), 0.5);
      expect(find(player, ".mo-layer").children).toHaveLength(0);
      expect(find(player, ".mo-pat").textContent).toBe("");
    });
    it("throws for a step that is not there", () => {
      expect(() => make().pose(99, 0)).toThrow("motion: step 100 is missing.");
    });
  });

  describe("touch", () => {
    it("draws a tap as a finger arriving, then down with a ring spreading", () => {
      const player = make();
      player.pose(1, 0.2);
      expect(all(player, ".mo-touch")).toHaveLength(1);
      expect(find(player, ".mo-touch").classList.contains("down")).toBe(false);
      expect(all(player, ".mo-ring")).toHaveLength(0);
      player.pose(1, 0.6);
      expect(find(player, ".mo-touch").classList.contains("down")).toBe(true);
      expect(find(player, ".mo-ring").style.transform).toBe(
        "translate(-50%,-50%) scale(1.7)",
      );
    });
    it("draws a hold as a ring that fills", () => {
      const player = make();
      player.pose(2, 0.9);
      expect(
        find(player, ".mo-touch circle").getAttribute("stroke-dasharray"),
      ).toBe("100 100");
    });
    it("draws a slide with its trail and carries the row along", () => {
      const player = make();
      vi.spyOn(
        find(player, ".mo-layer"),
        "getBoundingClientRect",
      ).mockReturnValue({
        left: 0,
        top: 0,
        width: 300,
        height: 600,
      } as DOMRect);
      player.pose(3, 0.82);
      expect(find(player, ".mo-tail").classList.contains("rev")).toBe(false);
      expect(find(player, ".mo-tail").style.width).toBe("78px");
      expect(find(player, ".mo-screen .row.focus").style.transform).toBe(
        "translateX(-66.3px)",
      );
      expect(find(player, ".mo-screen .row.focus").style.opacity).toBe("");
    });
    it("draws a deep slide to the end the other way, and lets the row fade", () => {
      const player = make();
      vi.spyOn(
        find(player, ".mo-layer"),
        "getBoundingClientRect",
      ).mockReturnValue({
        left: 0,
        top: 0,
        width: 300,
        height: 600,
      } as DOMRect);
      player.pose(4, 0.82);
      expect(find(player, ".mo-tail").classList.contains("rev")).toBe(true);
      expect(find(player, ".mo-tail").style.width).toBe("192px");
      expect(find(player, ".mo-screen .row.focus").style.opacity).toBe("0.4");
    });
    it("turns a slide round where text runs right to left", () => {
      const player = make();
      player.screen.style.direction = "rtl";
      player.pose(3, 0.5);
      expect(find(player, ".mo-tail").classList.contains("rev")).toBe(true);
      player.pose(4, 0.5);
      expect(find(player, ".mo-tail").classList.contains("rev")).toBe(false);
    });
    it("rolls the rows up under the heading, which keeps its place", () => {
      const player = make();
      player.pose(5, 0.88);
      expect(
        find(player, ".mo-screen .head").classList.contains("mo-stuck"),
      ).toBe(true);
      expect(find(player, ".mo-screen .head").style.transform).toBe("");
      expect(find(player, ".mo-screen .list").style.clipPath).toBe(
        "inset(0 -40px)",
      );
      expect(
        all(player, ".mo-screen .row").map((row) => row.style.transform),
      ).toEqual(["translateY(-140px)", "translateY(-140px)"]);
      expect(find(player, ".mo-tail.v").classList.contains("rev")).toBe(false);
      expect(onScroll).toHaveBeenCalledWith(player.screen);
    });
    it("rolls everything down together, since nothing stays then", () => {
      const player = make();
      player.pose(6, 0.88);
      expect(find(player, ".mo-screen .list").style.transform).toBe(
        "translateY(50px)",
      );
      expect(
        find(player, ".mo-screen .head").classList.contains("mo-stuck"),
      ).toBe(false);
      expect(find(player, ".mo-tail.v").classList.contains("rev")).toBe(true);
    });
    it("leaves the design alone until the content has moved", () => {
      const player = make();
      onScroll.mockClear();
      player.pose(6, 0);
      expect(onScroll).not.toHaveBeenCalled();
    });
    it("rolls what the step names in place of the profile's", () => {
      const player = make({
        id: "own",
        title: "Own",
        steps: [
          { frame: "a" },
          { do: "drag", move: ".top" },
          { do: "wheel", move: ".top" },
        ],
      });
      player.pose(1, 0.88);
      expect(find(player, ".mo-screen .top").style.transform).toBe(
        "translateY(-140px)",
      );
      player.pose(2, 0.9);
      expect(find(player, ".mo-screen .top").style.transform).toBe(
        "translateY(-140px)",
      );
    });
  });

  describe("keys", () => {
    it("draws a key as a keycap that goes down and comes back", () => {
      const player = make();
      player.pose(8, 0.1);
      expect(find(player, ".mo-key").textContent).toBe("Enter");
      expect(find(player, ".mo-key").classList.contains("down")).toBe(false);
      player.pose(8, 0.45);
      expect(find(player, ".mo-key").classList.contains("down")).toBe(true);
      expect(find(player, ".mo-key").style.transform).toBe("translateY(2px)");
    });
    it("keeps the keys of a run in one row from the corner, the earlier ones fainter, until a step that is not a key", () => {
      const player = make({
        id: "run",
        title: "Run",
        steps: [
          { frame: "a" },
          { do: "key", k: "Tab" },
          { do: "key", k: "Tab" },
          { do: "key", k: "Enter" },
          { do: "wait", ms: 1000 },
        ],
      });
      player.pose(3, 0.5);
      const row = find(player, ".mo-key-run");
      const caps = Array.from(row.children) as HTMLElement[];
      expect(caps.map((cap) => cap.textContent)).toEqual([
        "Tab",
        "Tab",
        "Enter",
      ]);
      expect(caps.map((cap) => Number(cap.style.opacity))).toEqual([
        expect.closeTo(0.3),
        expect.closeTo(0.65),
        1,
      ]);
      expect(caps.at(-1)?.classList.contains("down")).toBe(true);
      player.pose(4, 0.1);
      expect(all(player, ".mo-key-run .mo-key")).toHaveLength(3);
      player.pose(4, 0.9);
      expect(all(player, ".mo-key-run")).toHaveLength(0);
    });
    it("puts the sign of typing at the end of the row, after the keys of a run", () => {
      const player = make({
        id: "typed",
        title: "Typed",
        steps: [
          { frame: "a" },
          { do: "key", k: "Tab" },
          { do: "type", text: "hi", ms: 1000 },
        ],
      });
      player.pose(2, 0.1);
      const row = find(player, ".mo-key-run");
      expect(Array.from(row.children, (cap) => cap.textContent)).toEqual([
        "Tab",
        "abc",
      ]);
    });
    it("leaves the run out of the strip when keys are shown as letters", () => {
      const player = new Player(
        {
          id: "letters",
          title: "Letters",
          steps: [
            { frame: "a" },
            { do: "key", k: "Tab" },
            { do: "key", k: "Enter" },
          ],
        },
        into,
        { frames: FRAMES, profile, keys: "letters" },
      );
      player.pose(2, 0.5);
      expect(all(player, ".mo-key-run")).toHaveLength(0);
      expect(find(player, ".mo-keys-cap").textContent).toBe("⏎ Enter");
    });
    it("draws a keycap with no name when the step gives none", () => {
      const player = make({
        id: "k",
        title: "K",
        steps: [{ frame: "a" }, { do: "key" }],
      });
      player.pose(1, 0.1);
      expect(find(player, ".mo-key").textContent).toBe("");
    });
    it("types the words a frame shows in its line, letter by letter, before holding", () => {
      const player = make();
      player.pose(7, 0);
      expect(line(player).value).toBe("");
      expect(all(player, ".mo-typing")).toHaveLength(1);
      player.pose(7, 0.25);
      expect(line(player).value.length).toBeGreaterThan(0);
      expect(line(player).value.length).toBeLessThan(9);
      player.pose(7, 1);
      expect(line(player).value).toBe("Hello you");
      expect(all(player, ".mo-typing")).toHaveLength(0);
    });
    it("can show the keys as a strip over the line: the letters as they arrive, then a named key as a cap", () => {
      const player = new Player(TOUCH_SCENE, into, {
        frames: FRAMES,
        profile,
        keys: "letters",
      });
      player.pose(stepOf(TOUCH_SCENE, "type"), 0.67);
      expect(all(player, ".mo-typing")).toHaveLength(0);
      const strip = find(player, ".mo-keys");
      expect(strip.querySelector(".mo-keys-sign")?.textContent).toBe("abc");
      // Everything typed and pressed on the frame: its own words, then Enter by its sign, then the step's.
      expect(strip.querySelector(".mo-keys-past")?.textContent).toBe(
        "Hello you⏎a",
      );
      expect(strip.querySelector("b")?.textContent).toBe("b");
      // Over the line, so the words being typed stay in view.
      expect(strip.style.getPropertyValue("--mo-keys-over")).toBe("0px");
      player.pose(stepOf(TOUCH_SCENE, "type"), 1);
      expect(all(player, ".mo-keys")).toHaveLength(0);
      // A named key comes after the words the line holds, as a cap, and there is no keycap in the corner.
      player.pose(stepOf(TOUCH_SCENE, "key"), 0.4);
      const pressed = find(player, ".mo-keys");
      expect(pressed.querySelector(".mo-keys-past")?.textContent).toBe(
        "Hello you",
      );
      expect(pressed.querySelector("b")?.textContent).toBe("");
      expect(pressed.querySelector("kbd")?.className).toBe("mo-keys-cap down");
      expect(pressed.querySelector("kbd")?.textContent).toBe("⏎ Enter");
      expect(all(player, ".mo-key")).toHaveLength(0);
      player.pose(stepOf(TOUCH_SCENE, "key"), 0.9);
      expect(find(player, ".mo-keys kbd").className).toBe("mo-keys-cap");
      expect(Number(find(player, ".mo-keys").style.opacity)).toBeLessThan(1);
    });
    it("stands the strip of keys at the foot of the screen for a frame with no line, and draws none when no key is pressed", () => {
      const bare = new Player(
        {
          id: "bare",
          title: "Bare",
          steps: [{ frame: "plain" }, { do: "key", k: "Escape" }],
        },
        into,
        { frames: FRAMES, profile, keys: "letters" },
      );
      bare.pose(0, 0.5);
      expect(all(bare, ".mo-keys")).toHaveLength(0);
      bare.pose(1, 0.4);
      const strip = find(bare, ".mo-keys");
      expect(strip.querySelector("kbd")?.textContent).toBe("⎋ Escape");
      expect(strip.querySelector(".mo-keys-past")?.textContent).toBe("");
      expect(strip.style.getPropertyValue("--mo-keys-over")).toBe("");
    });
    it("keeps the typed words in the line for the steps that follow", () => {
      const player = make();
      player.pose(8, 0.5);
      expect(line(player).value).toBe("Hello you");
    });
    it("types a step's own words at the end of the line, or the frame's own into an empty line", () => {
      const player = make();
      player.pose(stepOf(TOUCH_SCENE, "type", 0), 0.67);
      expect(line(player).value).toBe("Hello youab");
      player.pose(stepOf(TOUCH_SCENE, "type", 1), 0.34);
      expect(line(player).value).toBe("Hel");
    });
    it("types nowhere when the frame has no line", () => {
      const player = make({
        id: "p",
        title: "P",
        steps: [
          { frame: "plain", type: true },
          { do: "type", text: "abc" },
          { do: "type" },
          { frame: "nope", type: true },
        ],
      });
      player.pose(1, 0.5);
      expect(find(player, ".mo-layer").children).toHaveLength(0);
      expect(player.durations).toEqual([900 + 400, 400, 400, 900 + 400]);
    });
  });

  describe("mouse", () => {
    it("shows no pointer until the first mouse step, then keeps it where that step left it", () => {
      const player = make(MOUSE_SCENE);
      player.pose(0, 1);
      expect(all(player, ".mo-ptr")).toHaveLength(0);
      player.pose(2, 1);
      expect(all(player, ".mo-ptr")).toHaveLength(1);
      player.pose(6, 1);
      expect(all(player, ".mo-ptr")).toHaveLength(1);
      expect(all(make(), ".mo-ptr")).toHaveLength(0);
    });
    it("starts the pointer near the foot of the screen and moves it to its target", () => {
      const player = make(MOUSE_SCENE);
      vi.spyOn(
        find(player, ".mo-layer"),
        "getBoundingClientRect",
      ).mockReturnValue({
        left: 0,
        top: 0,
        width: 1000,
        height: 500,
      } as DOMRect);
      player.pose(1, 0);
      expect(find(player, ".mo-ptr").style.left).toBe("800px");
      expect(find(player, ".mo-ptr").style.top).toBe("440px");
      player.pose(2, 1);
      expect(find(player, ".mo-ptr").style.left).toBe("0px");
    });
    it("draws a click as a ring at the pointer's tip, once it has arrived", () => {
      const player = make(MOUSE_SCENE);
      player.pose(3, 0.5);
      expect(all(player, ".mo-ring")).toHaveLength(0);
      player.pose(3, 0.8);
      expect(Number(find(player, ".mo-ring.sm").style.opacity)).toBeCloseTo(
        0.5,
      );
    });
    it("draws the wheel beside the pointer and rolls the content, where the pointer is or over a target", () => {
      const player = make(MOUSE_SCENE);
      player.pose(4, 0.9);
      expect(all(player, ".mo-wheel")).toHaveLength(1);
      expect(
        all(player, ".mo-screen .row").map((row) => row.style.transform),
      ).toEqual(["translateY(-140px)", "translateY(-140px)"]);
      player.pose(5, 0.9);
      expect(find(player, ".mo-screen .list").style.transform).toBe(
        "translateY(60px)",
      );
      expect(find(player, ".mo-wheel > i").style.transform).toMatch(
        /^translateY\(/,
      );
    });
  });

  describe("poseAt", () => {
    it("finds the step a moment falls in", () => {
      const player = make();
      player.poseAt(1200);
      expect(player.at).toBe(1);
      expect(player.clock).toBe(1200);
    });
    it("shows the last moment for a time past the end", () => {
      const player = make();
      player.poseAt(player.total + 5000);
      expect(player.at).toBe(TOUCH_SCENE.steps.length - 1);
      expect(all(player, ".mo-seg > i").at(-1)?.style.width).toBe("100%");
    });
  });

  describe("play and pause", () => {
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: [
          "requestAnimationFrame",
          "cancelAnimationFrame",
          "performance",
        ],
      });
    });
    it("runs the clock, and stops it where it is", () => {
      const player = make();
      player.play();
      player.play();
      expect(player.playing).toBe(true);
      const shownPlaying = find(player, ".mo-pp").innerHTML;
      expect(find(player, ".mo-pp").getAttribute("aria-label")).toBe("Pause");
      expect(find(player, ".mo-pp").title).toBe("Pause");
      vi.advanceTimersByTime(160);
      expect(player.clock).toBeGreaterThan(0);
      player.pause();
      const stopped = player.clock;
      expect(find(player, ".mo-pp").getAttribute("aria-label")).toBe("Play");
      expect(find(player, ".mo-pp").innerHTML).not.toBe(shownPlaying);
      vi.advanceTimersByTime(160);
      expect(player.clock).toBe(stopped);
    });
    it("suspends a scene that plays and resumes it from where it stopped, and leaves a paused one alone", () => {
      const player = make();
      player.resume();
      expect(player.playing).toBe(false);
      player.suspend();
      expect(player.suspended).toBe(false);
      player.play();
      vi.advanceTimersByTime(160);
      player.suspend();
      const stopped = player.clock;
      expect(player).toMatchObject({ playing: false, suspended: true });
      vi.advanceTimersByTime(160);
      expect(player.clock).toBe(stopped);
      player.resume();
      expect(player).toMatchObject({ playing: true, suspended: false });
      expect(player.clock).toBe(stopped);
      player.suspend();
      player.pause();
      player.resume();
      expect(player.playing).toBe(false);
    });
    it("runs faster at a higher speed", () => {
      const slow = make();
      const fast = make({ ...TOUCH_SCENE, id: "fast" });
      fast.speed = 2;
      slow.play();
      fast.play();
      vi.advanceTimersByTime(320);
      expect(fast.clock).toBeCloseTo(slow.clock * 2);
    });
    it("starts again at the end", () => {
      const player = make({
        id: "short",
        title: "Short",
        steps: [{ frame: "a", hold: 100 }],
      });
      player.play();
      vi.advanceTimersByTime(400);
      expect(player.playing).toBe(true);
      expect(player.clock).toBeLessThan(100);
    });
    it("stops on the last moment when the scene says not to loop", () => {
      const player = make({
        id: "once",
        title: "Once",
        loop: false,
        steps: [{ frame: "a", hold: 100 }],
      });
      player.play();
      vi.advanceTimersByTime(400);
      expect(player.playing).toBe(false);
      expect(player.clock).toBe(99);
    });
    it("plays once or again as the page says, whatever the scene says", () => {
      const once = new Player(
        { id: "page-once", title: "P", steps: [{ frame: "a", hold: 100 }] },
        into,
        { frames: FRAMES, profile, loop: false },
      );
      const again = new Player(
        {
          id: "page-again",
          title: "P",
          loop: false,
          steps: [{ frame: "a", hold: 100 }],
        },
        into,
        { frames: FRAMES, profile, loop: true },
      );
      expect([once.loop, again.loop]).toEqual([false, true]);
      once.play();
      again.play();
      vi.advanceTimersByTime(400);
      expect(once.playing).toBe(false);
      expect(again.playing).toBe(true);
      again.pause();
    });
    it("stops at the end once set not to loop, while it plays", () => {
      const player = make({
        id: "turned",
        title: "Turned",
        steps: [{ frame: "a", hold: 100 }],
      });
      player.play();
      vi.advanceTimersByTime(150);
      expect(player.playing).toBe(true);
      player.setLoop(false);
      vi.advanceTimersByTime(400);
      expect(player.playing).toBe(false);
      expect(player.clock).toBe(99);
    });
  });

  describe("events", () => {
    it("says when the step in view changes, and not when it stays", () => {
      const onStep = vi.fn();
      const player = new Player(TOUCH_SCENE, into, {
        frames: FRAMES,
        profile,
        onStep,
      });
      player.pose(0, 0.5);
      expect(onStep).not.toHaveBeenCalled();
      player.pose(2, 0.1);
      player.pose(2, 0.9);
      expect(onStep.mock.calls).toEqual([[2]]);
    });
    it("says when the scene ends, whether it starts again or stops", () => {
      vi.useFakeTimers({
        toFake: [
          "requestAnimationFrame",
          "cancelAnimationFrame",
          "performance",
        ],
      });
      const onEnd = vi.fn();
      const steps: Scene["steps"] = [{ frame: "a", hold: 100 }];
      const looping = new Player({ id: "l", title: "L", steps }, into, {
        frames: FRAMES,
        profile,
        onEnd,
      });
      looping.play();
      vi.advanceTimersByTime(150);
      expect(onEnd).toHaveBeenCalledTimes(1);
      looping.pause();
      const once = new Player(
        { id: "o", title: "O", loop: false, steps },
        into,
        { frames: FRAMES, profile, onEnd },
      );
      once.play();
      vi.advanceTimersByTime(400);
      expect(onEnd).toHaveBeenCalledTimes(2);
    });
  });

  describe("practice", () => {
    const PRACTICE: Scene = {
      id: "practice",
      title: "Practice",
      steps: [
        { frame: "a", hold: 100 },
        { do: "tap", on: ".row.focus", practice: true, ms: 400 },
        { do: "tap", practice: true, ms: 400 },
        { frame: "b", hold: 100 },
      ],
    };
    const practising = (practice = true): Player =>
      new Player(PRACTICE, into, { frames: FRAMES, profile, practice });
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: [
          "requestAnimationFrame",
          "cancelAnimationFrame",
          "performance",
        ],
      });
    });

    it("plays straight through a step marked for practice when the page did not ask for practice", () => {
      const player = practising(false);
      player.play();
      vi.advanceTimersByTime(300);
      expect(player.playing).toBe(true);
      expect(player.awaiting).toBeUndefined();
    });
    it("stops at a step marked for practice, with its symbol in place, and says it is the reader's turn", () => {
      const player = practising();
      player.play();
      vi.advanceTimersByTime(300);
      expect(player.playing).toBe(false);
      expect(player.awaiting).toBe(1);
      expect(player.root.classList.contains("mo-awaiting")).toBe(true);
      expect(all(player, ".mo-touch")).toHaveLength(1);
      expect(find(player, ".mo-pat").textContent).toBe("Your turn · Tap");
      vi.advanceTimersByTime(2000);
      expect(player.at).toBe(1);
    });
    it("goes on when the reader presses what the step aims at, and not for a press elsewhere", () => {
      const player = practising();
      player.play();
      vi.advanceTimersByTime(300);
      find(player, ".mo-screen .head").click();
      expect(player.awaiting).toBe(1);
      find(player, ".mo-screen .row.focus").click();
      expect(player.awaiting).toBeUndefined();
      expect(player.playing).toBe(true);
      expect(player.root.classList.contains("mo-awaiting")).toBe(false);
    });
    it("takes a press anywhere on the frame for a step that aims at nothing", () => {
      const player = practising();
      player.play();
      vi.advanceTimersByTime(300);
      find(player, ".mo-screen .row.focus").click();
      vi.advanceTimersByTime(400);
      expect(player.awaiting).toBe(2);
      find(player, ".mo-screen .head").click();
      expect(player.awaiting).toBeUndefined();
      vi.advanceTimersByTime(320);
      expect(player.at).toBe(3);
    });
    it("asks again the next time round", () => {
      const player = practising();
      player.play();
      vi.advanceTimersByTime(300);
      find(player, ".mo-screen .row.focus").click();
      vi.advanceTimersByTime(400);
      find(player, ".mo-screen .head").click();
      vi.advanceTimersByTime(1500);
      expect(player.awaiting).toBe(1);
    });
    it("lets go of the step when the reader steps or scrubs away instead", () => {
      const player = practising();
      player.play();
      vi.advanceTimersByTime(300);
      player.goToKeyframe(1);
      expect(player.awaiting).toBeUndefined();
      expect(player.root.classList.contains("mo-awaiting")).toBe(false);
      find(player, ".mo-screen").click();
      expect(player.playing).toBe(false);
    });
  });

  describe("destroy", () => {
    it("stops the scene and takes its figure off the page", () => {
      const player = make();
      player.play();
      player.destroy();
      expect(player.playing).toBe(false);
      expect(into.querySelector(".motion-figure")).toBeNull();
    });
  });

  describe("time", () => {
    it("reads how far in, and follows the moment in view", () => {
      const player = make();
      const time = find(player, ".mo-time");
      expect(time.textContent).toBe("0.0 s");
      expect(time.title).toBe("Elapsed");
      player.poseAt(1200);
      expect(time.textContent).toBe("1.2 s");
    });
    it("goes on to the total, then to what is left, then round again, when pressed", () => {
      const player = make();
      const time = find(player, ".mo-time");
      const total = `${(player.total / 1000).toFixed(1)} s`;
      const left = `−${((player.total - 1200) / 1000).toFixed(1)} s`;
      player.poseAt(1200);
      const seen = [1, 2, 3].map(() => {
        time.click();
        return `${player.timeMode} ${time.title} ${time.textContent}`;
      });
      expect(seen).toEqual([
        `total Total ${total}`,
        `remaining Remaining ${left}`,
        "elapsed Elapsed 1.2 s",
      ]);
    });
  });

  describe("controls", () => {
    it("plays and pauses from its button", () => {
      const player = make();
      find(player, ".mo-pp").click();
      expect(player.playing).toBe(true);
      find(player, ".mo-pp").click();
      expect(player.playing).toBe(false);
    });
    it("reads its speed beside the time, and goes on to the next one, slowest first, when pressed", () => {
      const player = make();
      const speed = find(player, ".mo-speed");
      expect(speed.textContent).toBe("1×");
      expect(speed.nextElementSibling).toBe(find(player, ".mo-time"));
      const seen = [1, 2, 3].map(() => {
        speed.click();
        return `${player.speed} ${speed.textContent}`;
      });
      expect(seen).toEqual(["2 2×", "0.5 ½×", "1 1×"]);
    });
    it("goes through the speeds a page names instead, with the speed as written always among them", () => {
      const player = new Player(TOUCH_SCENE, into, {
        frames: FRAMES,
        profile,
        speeds: [4, 0.25, 4],
      });
      expect(player.speeds).toEqual([0.25, 1, 4]);
      find(player, ".mo-speed").click();
      expect(player.speed).toBe(4);
    });
    it("goes forward from keyframe to keyframe, shown settled, and round again", () => {
      const player = make(MOUSE_SCENE);
      const forward = all(player, ".mo-st").at(1) as HTMLElement;
      player.play();
      forward.click();
      expect(player.playing).toBe(false);
      expect(player.at).toBe(6);
      expect(all(player, ".mo-seg > i").at(6)?.style.width).toBe("100%");
      forward.click();
      expect(player.at).toBe(0);
    });
    it("goes back to the frame an interaction started from, then to the frame before, and round", () => {
      const player = make(MOUSE_SCENE);
      const back = all(player, ".mo-st").at(0) as HTMLElement;
      player.pose(3, 0.5);
      back.click();
      expect(player.at).toBe(0);
      back.click();
      expect(player.at).toBe(6);
      back.click();
      expect(player.at).toBe(0);
    });
    it("scrubs along the bar while it is pressed", () => {
      const player = make();
      const bar = find(player, ".mo-tl");
      bar.setPointerCapture = vi.fn();
      vi.spyOn(bar, "getBoundingClientRect").mockReturnValue({
        left: 100,
        width: 200,
      } as DOMRect);
      player.play();
      bar.dispatchEvent(
        new PointerEvent("pointerdown", { clientX: 200, pointerId: 7 }),
      );
      expect(player.playing).toBe(false);
      expect(bar.setPointerCapture).toHaveBeenCalledWith(7);
      expect(player.clock).toBeCloseTo(player.total / 2);
      bar.onpointermove?.(new PointerEvent("pointermove", { clientX: 500 }));
      expect(player.clock).toBeCloseTo(player.total * 0.9999);
      bar.dispatchEvent(new PointerEvent("pointerup"));
      expect(bar.onpointermove).toBeNull();
    });
    it("scrubs to the start on a bar that has no width yet", () => {
      const player = make();
      const bar = find(player, ".mo-tl");
      bar.setPointerCapture = vi.fn();
      bar.dispatchEvent(
        new PointerEvent("pointerdown", { clientX: -5, pointerId: 1 }),
      );
      expect(player.clock).toBe(0);
    });
  });

  describe("states", () => {
    const marked = (player: Player, mark: string): string[] =>
      all(player, `.mo-screen [data-mo-${mark}]`).map(
        (element) => element.className,
      );
    const custom = (html: string, steps: Scene["steps"]): Player =>
      new Player({ id: "custom", title: "Custom", steps }, into, {
        frames: { ...FRAMES, c: { ...FRAMES.a, id: "c", html } },
        profile: mergeProfile({
          ...PROFILE,
          line: ".line",
          readLine: () => "Hi",
          writeLine: () => {},
        }),
      });

    it("marks what the pointer is over, and what holds it, as hovered", () => {
      const player = make(MOUSE_SCENE);
      const move = stepOf(MOUSE_SCENE, "move");
      player.pose(move, 0.5);
      expect(marked(player, "hover")).toEqual([]);
      player.pose(move, 0.9);
      expect(marked(player, "hover")).toEqual(["list", "row"]);
      expect(player.screen.hasAttribute("data-mo-hover")).toBe(false);
    });
    it("marks what is pressed while it is pressed", () => {
      const player = make();
      const tap = stepOf(TOUCH_SCENE, "tap");
      player.pose(tap, 0.2);
      expect(marked(player, "active")).toEqual([]);
      player.pose(tap, 0.5);
      expect(marked(player, "active")).toEqual(["list", "row focus"]);
      expect(marked(player, "hover")).toEqual([]);
    });
    it("gives the focus to a field that is clicked, and shows it, since words go there", () => {
      const player = make(MOUSE_SCENE);
      const click = stepOf(MOUSE_SCENE, "click");
      player.pose(click, 0.5);
      expect(marked(player, "focus")).toEqual([]);
      player.pose(click, 0.7);
      expect(marked(player, "focus")).toEqual(["line"]);
      expect(marked(player, "focus-visible")).toEqual(["line"]);
      expect(marked(player, "focus-within")).toEqual(["line"]);
      player.pose(click + 1, 0.5);
      expect(marked(player, "focus")).toEqual(["line"]);
    });
    it("gives no focus to what cannot hold it", () => {
      const player = make();
      player.pose(stepOf(TOUCH_SCENE, "tap"), 0.9);
      expect(marked(player, "focus")).toEqual([]);
    });
    it("gives the focus to the line while words are typed", () => {
      const player = make();
      player.pose(stepOf(TOUCH_SCENE, "type"), 0.5);
      expect(marked(player, "focus")).toEqual(["line"]);
      expect(marked(player, "focus-visible")).toEqual(["line"]);
    });
    it("gives the focus to a button that is pressed without showing it, and marks what holds the button", () => {
      const player = custom(
        '<form class="bar"><button class="go">Go</button></form>',
        [{ frame: "c" }, { do: "tap", on: ".go" }],
      );
      player.pose(1, 0.9);
      expect(marked(player, "focus")).toEqual(["go"]);
      expect(marked(player, "focus-visible")).toEqual([]);
      expect(marked(player, "focus-within")).toEqual(["bar", "go"]);
    });
    it("gives the focus to the field inside a line, or to the line itself when it has none", () => {
      const steps: Scene["steps"] = [{ frame: "c" }, { do: "type" }];
      const field = custom('<div class="line"><input class="in"></div>', steps);
      field.pose(1, 0.5);
      expect(marked(field, "focus")).toEqual(["in"]);
      const bare = custom('<div class="line">Hi</div>', steps);
      bare.pose(1, 0.5);
      expect(marked(bare, "focus")).toEqual(["line"]);
    });
    it("gives no focus when the frame has no line, or when only the screen could hold it", () => {
      const none = custom("<p>Nothing</p>", [{ frame: "c" }, { do: "type" }]);
      none.pose(1, 0.5);
      expect(marked(none, "focus")).toEqual([]);
      const player = make();
      player.screen.setAttribute("tabindex", "0");
      player.pose(stepOf(TOUCH_SCENE, "tap"), 0.9);
      expect(marked(player, "focus")).toEqual([]);
      expect(player.screen.hasAttribute("data-mo-focus")).toBe(false);
    });
    it("marks a link as visited once it has been pressed, and not what is no link", () => {
      const player = custom(
        '<a class="there" href="#there"><b class="in">There</b></a><a class="other" href="#other">Other</a>',
        [{ frame: "c" }, { do: "tap", on: ".in" }, { do: "wait" }],
      );
      player.pose(1, 0.2);
      expect(marked(player, "visited")).toEqual([]);
      player.pose(2, 0.5);
      expect(marked(player, "visited")).toEqual(["there"]);
      const plain = make();
      plain.pose(stepOf(TOUCH_SCENE, "tap") + 1, 0.5);
      expect(marked(plain, "visited")).toEqual([]);
    });
    it("outlines what a click presses when the page asks for it", () => {
      const player = new Player(MOUSE_SCENE, into, {
        frames: FRAMES,
        profile,
        outline: { click: true },
      });
      player.pose(stepOf(MOUSE_SCENE, "click"), 0.9);
      expect(marked(player, "outline")).toEqual(["line"]);
      expect(all(player, ".mo-layer .mo-outline")).toHaveLength(1);
    });
    it("draws each moment afresh, so a mark does not outlive its moment", () => {
      const player = make();
      const tap = stepOf(TOUCH_SCENE, "tap");
      player.pose(tap, 0.5);
      player.pose(tap, 0.95);
      expect(marked(player, "active")).toEqual([]);
    });
  });

  describe("menu", () => {
    const gifBytes = Uint8Array.from([71, 73, 70]);
    const settled = async (): Promise<void> => {
      for (let turn = 0; turn < 6; turn += 1) await Promise.resolve();
    };
    beforeEach(() => {
      vi.mocked(recordGif).mockReset();
      vi.mocked(saveFile).mockReset();
    });

    it("opens and closes behind three dots", () => {
      const player = make();
      const more = find(player, ".mo-more");
      const menu = find(player, ".mo-menu");
      expect(more.textContent).toBe("⋮");
      expect(menu.hidden).toBe(true);
      more.click();
      expect(menu.hidden).toBe(false);
      expect(more.getAttribute("aria-expanded")).toBe("true");
      expect(find(player, ".mo-gif").textContent).toBe("Download as GIF");
      more.click();
      expect(menu.hidden).toBe(true);
      expect(more.getAttribute("aria-expanded")).toBe("false");
    });
    it("turns playing again on and off, says which, and stays open", () => {
      const player = make();
      const more = find(player, ".mo-more");
      const loop = find(player, ".mo-loop");
      more.click();
      expect(loop.textContent).toBe("Loop");
      expect(loop.getAttribute("aria-pressed")).toBe("true");
      loop.click();
      expect(player.loop).toBe(false);
      expect(loop.getAttribute("aria-pressed")).toBe("false");
      expect(find(player, ".mo-menu").hidden).toBe(false);
      loop.click();
      expect(player.loop).toBe(true);
      expect(loop.getAttribute("aria-pressed")).toBe("true");
    });
    it("shows a scene that says not to loop with its entry off", () => {
      const player = make({
        id: "off",
        title: "Off",
        loop: false,
        steps: [{ frame: "a", hold: 100 }],
      });
      expect(find(player, ".mo-loop").getAttribute("aria-pressed")).toBe(
        "false",
      );
    });
    it("records the scene and hands the reader the file, saying how far it is meanwhile", async () => {
      const player = make();
      const more = find(player, ".mo-more");
      const seen: string[] = [];
      vi.mocked(recordGif).mockImplementation(async (_player, options) => {
        seen.push(`${more.textContent} ${more.title}`);
        options?.onProgress?.(0.416);
        seen.push(`${more.textContent} ${more.title}`);
        return gifBytes;
      });
      more.click();
      find(player, ".mo-gif").click();
      expect(find(player, ".mo-menu").hidden).toBe(true);
      await settled();
      expect(seen).toEqual(["0% Recording", "42% Recording"]);
      expect(vi.mocked(recordGif).mock.calls.at(0)?.at(0)).toBe(player);
      expect(saveFile).toHaveBeenCalledWith(gifBytes, "touch.gif", "image/gif");
      expect(`${more.textContent} ${more.title}`).toBe("⋮ More");
    });
    it("gives the dots back and says why when the scene cannot be recorded", async () => {
      const player = make();
      const more = find(player, ".mo-more");
      const said = vi.spyOn(console, "error").mockImplementation(() => {});
      const reason = new Error("no canvas");
      vi.mocked(recordGif).mockRejectedValue(reason);
      find(player, ".mo-gif").click();
      await settled();
      expect(saveFile).not.toHaveBeenCalled();
      expect(said).toHaveBeenCalledWith(
        "motion: the scene could not be recorded.",
        reason,
      );
      expect(more.textContent).toBe("⋮");
      said.mockRestore();
    });
  });

  describe("exportGif", () => {
    beforeEach(() => {
      vi.mocked(recordGif).mockReset();
    });

    it("gives the bytes of the recording, and leaves the player paused at the moment it was on", async () => {
      const player = make();
      const bytes = Uint8Array.from([1, 2, 3]);
      vi.mocked(recordGif).mockImplementation(async (recorded) => {
        recorded.poseAt(3000);
        return bytes;
      });
      player.poseAt(1200);
      player.play();
      expect(await player.exportGif()).toBe(bytes);
      expect(player.playing).toBe(false);
      expect(player.clock).toBe(1200);
    });
    it("goes back to its moment when the recording fails, too", async () => {
      const player = make();
      vi.mocked(recordGif).mockImplementation(async (recorded) => {
        recorded.poseAt(3000);
        throw new Error("no canvas");
      });
      player.poseAt(1200);
      await expect(player.exportGif()).rejects.toThrow("no canvas");
      expect(player.clock).toBe(1200);
    });
  });

  describe("audit", () => {
    it("finds frames that do not exist and targets that match nothing, and puts the moment back", () => {
      const player = make({
        id: "odd",
        title: "Odd",
        steps: [
          { frame: "a" },
          { do: "tap", on: ".row" },
          { do: "tap", on: ".gone" },
          { do: "wait" },
          { frame: "nope" },
        ],
      });
      player.poseAt(1000);
      expect(player.audit()).toEqual([
        "odd, step 3: .gone matches nothing in a.",
        "odd, step 5: no frame is named nope.",
      ]);
      expect(player.at).toBe(1);
    });
    it("finds nothing in a sound scene", () => {
      expect(make(MOUSE_SCENE).audit()).toEqual([]);
    });
  });
});
