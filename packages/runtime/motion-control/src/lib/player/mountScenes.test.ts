// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FRAMES,
  MOUSE_SCENE,
  PROFILE,
  TOUCH_SCENE,
} from "../../../testing/fixtures.js";
import mountScenes from "./mountScenes.js";

type Watch = (entries: { target: Element; isIntersecting: boolean }[]) => void;
/** An observer of the viewport as the test stands it in: what it calls, how it was set, and what it watches. */
interface Watcher {
  callback: Watch;
  options: IntersectionObserverInit;
  watched: Element[];
}
let watchers: Watcher[];
let fontsReady: () => void;
let still: boolean;

/** The observer that says when a figure comes near the viewport, and the one that says when it is in view. */
const near = (): Watcher | undefined =>
  watchers.find((one) => one.options.rootMargin !== undefined);
const view = (): Watcher | undefined =>
  watchers.find((one) => one.options.threshold !== undefined);
const enter = (watcher: Watcher | undefined, target: Element, inView = true) =>
  watcher?.callback([{ target, isIntersecting: inView }]);

beforeEach(() => {
  document.body.innerHTML =
    '<div id="out"></div><div id="legend"></div><div data-frame="a" data-code="A1"><input value="Hi"></div>';
  document.documentElement.className = "";
  location.hash = "";
  watchers = [];
  still = false;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      private readonly watcher: Watcher;
      constructor(callback: Watch, options: IntersectionObserverInit = {}) {
        this.watcher = { callback, options, watched: [] };
        watchers.push(this.watcher);
      }
      observe(element: Element): void {
        this.watcher.watched.push(element);
      }
      unobserve(element: Element): void {
        this.watcher.watched = this.watcher.watched.filter(
          (one) => one !== element,
        );
      }
      disconnect(): void {
        this.watcher.watched = [];
      }
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: still }));
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      ready: new Promise<void>((resolve) => {
        fontsReady = resolve;
      }),
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const into = (): HTMLElement => document.getElementById("out") as HTMLElement;
const mount = (extra = {}) =>
  mountScenes({
    scenes: [TOUCH_SCENE, MOUSE_SCENE],
    into: into(),
    frames: FRAMES,
    profile: PROFILE,
    ...extra,
  });

describe("mountScenes", () => {
  it("puts one figure per scene into the element", () => {
    const mounted = mount();
    expect(into().classList.contains("mo-out")).toBe(true);
    expect(Array.from(into().children).map((figure) => figure.id)).toEqual([
      "touch",
      "mouse",
    ]);
    expect(mounted.players).toHaveLength(2);
    expect(mounted.frames).toBe(FRAMES);
  });
  it("collects the frames of the page when none are given", () => {
    const mounted = mountScenes({
      scenes: [{ id: "one", title: "One", steps: [{ frame: "A1" }] }],
      into: into(),
    });
    expect(Object.keys(mounted.frames)).toEqual(["a", "A1"]);
    expect(mounted.players.at(0)?.screen.querySelector("input")).not.toBeNull();
  });
  it("fills the legend when given a place for it", () => {
    mount({ legend: document.getElementById("legend") });
    expect(
      document.querySelectorAll("#legend .mo-spec").length,
    ).toBeGreaterThan(0);
  });
  it("shows one scene alone when asked, or when the address names one", () => {
    const mounted = mount({ solo: "mouse" });
    expect(document.documentElement.classList.contains("mo-solo")).toBe(true);
    expect(
      mounted.players.map((player) => player.root.classList.contains("mo-one")),
    ).toEqual([false, true]);
    document.body.innerHTML = '<div id="out"></div>';
    const second = mount();
    expect(document.documentElement.classList.contains("mo-solo")).toBe(false);
    location.hash = "#touch";
    window.dispatchEvent(new Event("hashchange"));
    expect(
      second.players.map((player) => player.root.classList.contains("mo-one")),
    ).toEqual([true, false]);
  });
  it("draws a figure's frames only once it comes near the viewport, showing its first frame until then", () => {
    const mounted = mount();
    const [touch, mouse] = mounted.players;
    expect(near()?.watched).toEqual([touch?.root, mouse?.root]);
    expect(near()?.options).toEqual({ root: document, rootMargin: "100%" });
    expect(touch?.prepared).toBe(false);
    expect(touch?.screen.querySelector(".line")).not.toBeNull();
    expect(touch?.screen.style.height).toBe("");
    const fit = vi.spyOn(touch as NonNullable<typeof touch>, "fit");
    enter(near(), touch?.root as Element);
    enter(near(), document.body);
    expect(touch?.prepared).toBe(true);
    expect(fit).toHaveBeenCalledOnce();
    expect(mouse?.prepared).toBe(false);
    expect(near()?.watched).toEqual([mouse?.root]);
  });
  it("measures how near a figure is against the browser's viewport on an embedded page, which is all in its own frame at once", () => {
    vi.spyOn(window.parent, "postMessage").mockImplementation(() => {});
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe(): void {}
        disconnect(): void {}
      },
    );
    const mounted = mount({ embedded: true });
    expect(near()?.options).toEqual({ rootMargin: "100%" });
    expect(mounted.players.at(0)?.prepared).toBe(false);
  });
  it("measures against the browser's viewport where the browser cannot measure against a document", () => {
    const Watching = IntersectionObserver;
    vi.stubGlobal(
      "IntersectionObserver",
      class extends Watching {
        constructor(
          callback: IntersectionObserverCallback,
          options: IntersectionObserverInit = {},
        ) {
          if (options.root !== undefined) {
            throw new TypeError("root is not an Element");
          }
          super(callback, options);
        }
      },
    );
    const mounted = mount();
    const [touch] = mounted.players;
    expect(near()?.options).toEqual({ rootMargin: "100%" });
    enter(near(), touch?.root as Element);
    expect(touch?.prepared).toBe(true);
  });
  it("plays a scene while it is in view, and goes on from where it was when it comes back", () => {
    const mounted = mount();
    const [touch, mouse] = mounted.players;
    expect(view()?.watched).toEqual([touch?.root, mouse?.root]);
    view()?.callback([
      { target: touch?.root as Element, isIntersecting: true },
      { target: document.body, isIntersecting: true },
    ]);
    expect(touch?.playing).toBe(true);
    expect(touch?.prepared).toBe(true);
    expect(mouse?.playing).toBe(false);
    touch?.poseAt(1500);
    enter(view(), touch?.root as Element, false);
    expect(touch?.playing).toBe(false);
    expect(touch?.clock).toBe(1500);
    enter(view(), touch?.root as Element);
    expect(touch?.playing).toBe(true);
    expect(touch?.clock).toBe(1500);
    mounted.destroy();
  });
  it("leaves a scene the reader paused as it is when it comes back into view", () => {
    const mounted = mount();
    const touch = mounted.players.at(0);
    enter(view(), touch?.root as Element);
    touch?.pause();
    enter(view(), touch?.root as Element, false);
    enter(view(), touch?.root as Element);
    expect(touch?.playing).toBe(false);
  });
  it("does not start a scene by itself when told not to, but still stops and goes on with the viewport", () => {
    const mounted = mount({ autoplay: false });
    const touch = mounted.players.at(0);
    enter(view(), touch?.root as Element);
    expect(touch?.playing).toBe(false);
    touch?.play();
    enter(view(), touch?.root as Element, false);
    expect(touch?.playing).toBe(false);
    enter(view(), touch?.root as Element);
    expect(touch?.playing).toBe(true);
    mounted.destroy();
  });
  it("draws and plays every scene at once when told not to watch the viewport, or where it cannot", () => {
    const eager = mount({ lazy: false });
    expect(watchers).toEqual([]);
    expect(eager.players.map((player) => player.prepared)).toEqual([
      true,
      true,
    ]);
    expect(eager.players.map((player) => player.playing)).toEqual([true, true]);
    eager.destroy();
    vi.stubGlobal("IntersectionObserver", undefined);
    const blind = mount({ autoplay: false });
    expect(blind.players.map((player) => player.prepared)).toEqual([
      true,
      true,
    ]);
    expect(blind.players.map((player) => player.playing)).toEqual([
      false,
      false,
    ]);
  });
  it("plays for a reader who asks for reduced motion, each step a cut to its end", () => {
    still = true;
    const mounted = mount();
    const touch = mounted.players.at(0);
    enter(view(), touch?.root as Element);
    expect(touch?.playing).toBe(true);
    mounted.destroy();
    const asked = mount({ reducedMotion: false });
    asked.pose("touch", 0, 0);
    expect(asked.players.at(0)?.screen.style.opacity).toBe("0.55");
    still = false;
    const forced = mount({ reducedMotion: true });
    forced.pose("touch", 0, 0);
    expect(forced.players.at(0)?.screen.style.opacity).toBe("1");
  });
  it("fits again when fonts arrive and when the window settles on a new size", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const mounted = mount();
    // A figure not yet near the viewport is fitted when it comes near, not before.
    mounted.players.at(0)?.prepare();
    const fits = mounted.players.map((player) => vi.spyOn(player, "fit"));
    fontsReady();
    await Promise.resolve();
    await Promise.resolve();
    expect(fits.map((fit) => fit.mock.calls.length)).toEqual([1, 0]);
    window.dispatchEvent(new Event("resize"));
    window.dispatchEvent(new Event("resize"));
    vi.advanceTimersByTime(200);
    expect(fits.map((fit) => fit.mock.calls.length)).toEqual([2, 0]);
  });
  it("poses a scene at any moment, pausing it", () => {
    const mounted = mount();
    const touch = mounted.players.at(0);
    touch?.play();
    mounted.pose("touch", 2, 0.5);
    expect(touch?.playing).toBe(false);
    expect(touch?.at).toBe(2);
    expect(() => mounted.pose("gone", 0, 0)).toThrow(
      "motion: no scene is named gone.",
    );
  });
  it("tells the embedding page its height when it is shown in an iframe", () => {
    const observe = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = observe;
        disconnect(): void {}
      },
    );
    const post = vi
      .spyOn(window.parent, "postMessage")
      .mockImplementation(() => {});
    mount();
    expect(observe).not.toHaveBeenCalled();
    mount({ embedded: true });
    expect(observe).toHaveBeenCalledWith(document.documentElement);
    expect(post).toHaveBeenCalledWith(
      { type: "motion:height", height: document.documentElement.scrollHeight },
      "*",
    );
  });
  it("puts every figure's title where it is asked to stand", () => {
    const below = mount({ title: "below" });
    expect(below.players.at(0)?.root.querySelector(".mo-top")).toBeNull();
    const bare = mount({ show: { timeline: false } });
    expect(
      bare.players.every((player) =>
        player.root.classList.contains("mo-no-timeline"),
      ),
    ).toBe(true);
    const lettered = mount({ keys: "letters" });
    lettered.pose(lettered.players.at(0)?.scene.id ?? "", 9, 0.5);
    expect(document.querySelectorAll(".mo-keys")).toHaveLength(1);
    const paced = mount({ speeds: [3] });
    expect(paced.players.at(0)?.speeds).toEqual([1, 3]);
    const once = mount({ loop: false });
    expect(once.players.map((player) => player.loop)).toEqual([false, false]);
    const above = mount();
    expect(
      above.players.map((player) => player.root.firstElementChild?.className),
    ).toEqual(["mo-meta mo-top", "mo-meta mo-top"]);
  });
  it("passes on when a scene's step changes and when it ends, with the scene's id", () => {
    const onStep = vi.fn();
    const onEnd = vi.fn();
    const mounted = mount({ onStep, onEnd, practice: true });
    const first = mounted.players.at(0);
    mounted.pose(first?.scene.id ?? "", 1, 0.5);
    expect(onStep).toHaveBeenCalledWith(first?.scene.id, 1);
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    first?.poseAt((first?.total ?? 0) - 10);
    first?.play();
    vi.advanceTimersByTime(100);
    first?.pause();
    vi.useRealTimers();
    expect(onEnd).toHaveBeenCalledWith(first?.scene.id);
  });
  it("can be taken down: the figures leave the page and the window is no longer listened to", () => {
    const stop = vi.spyOn(globalThis, "removeEventListener");
    const mounted = mount();
    const figures = (): number =>
      document.querySelectorAll(".motion-figure").length;
    expect(figures()).toBeGreaterThan(0);
    mounted.destroy();
    expect(figures()).toBe(0);
    expect(mounted.players).toEqual([]);
    expect(watchers.flatMap((watcher) => watcher.watched)).toEqual([]);
    expect(stop.mock.calls.map(([name]) => name).sort()).toEqual([
      "hashchange",
      "resize",
    ]);
    stop.mockRestore();
  });
  it("audits every scene", () => {
    expect(mount().audit()).toEqual([
      "touch, step 13: no frame is named nope.",
    ]);
  });
});
