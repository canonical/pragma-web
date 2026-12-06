import type { Scene } from "@canonical/motion-control/cast";
import { NEAR } from "@canonical/motion-control/dom";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MotionScene } from "../MotionScene/index.js";
import { frames, PROFILE, REMOVE } from "../testing/fixtures.js";
import type { UseMotionOptions } from "./types.js";
import useMotion from "./useMotion.js";

/** The least a page draws to play a scene with the hook: a screen with its frames, a layer, and a few buttons. */
const Harness = ({
  scene,
  options,
}: {
  scene: Scene;
  options?: UseMotionOptions;
}) => {
  // The test browser has a viewport that never says what is in it: unless a test watches one of its own, every
  // scene is drawn at once, and none starts by itself.
  const motion = useMotion(scene, { lazy: false, autoPlay: false, ...options });
  return (
    <div>
      <div ref={motion.screenRef} data-testid="screen">
        {frames}
      </div>
      <div ref={motion.layerRef} />
      <output data-testid="state">
        {`${motion.position.index} ${motion.playing ? "playing" : "still"} ${motion.speed}`}
      </output>
      <output data-testid="drawn">
        {motion.moment ? `drawn at ${motion.moment.fade}` : "waiting"}
      </output>
      <output data-testid="motion">
        {motion.reducedMotion ? "cuts" : "full"}
      </output>
      <button type="button" onClick={motion.play}>
        play
      </button>
      <button type="button" onClick={motion.pause}>
        pause
      </button>
      <button type="button" onClick={() => motion.stepKeyframe(1)}>
        next
      </button>
      <button type="button" onClick={motion.cycleSpeed}>
        speed
      </button>
      <button type="button" onClick={() => motion.setLoop(!motion.loop)}>
        {motion.loop ? "loops" : "once"}
      </button>
    </div>
  );
};
const state = (): string | null => screen.getByTestId("state").textContent;
const ONCE: Scene = { ...REMOVE, id: "once", loop: false };

const drawn = (): string | null => screen.getByTestId("drawn").textContent;
/** The options as an application that says nothing about them leaves them. */
const LEFT_OUT: UseMotionOptions = { lazy: undefined, autoPlay: undefined };

type Watch = (entries: { isIntersecting: boolean }[]) => void;
/** The observers of the viewport, by how they were set: the one for coming near, and the one for being in view. */
let watchers: { callback: Watch; options: IntersectionObserverInit }[];
let stopped: number;
let still: boolean;
const near = (inView = true): void =>
  act(() =>
    watchers
      .findLast((one) => one.options.rootMargin !== undefined)
      ?.callback([{ isIntersecting: inView }]),
  );
const view = (inView = true): void =>
  act(() =>
    watchers
      .findLast((one) => one.options.threshold !== undefined)
      ?.callback([{ isIntersecting: inView }]),
  );

beforeEach(() => {
  watchers = [];
  stopped = 0;
  still = false;
  vi.stubGlobal("matchMedia", () => ({ matches: still }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useMotion", () => {
  it("starts on the first step of the scene, still, as written", () => {
    render(<Harness scene={REMOVE} />);
    expect(state()).toBe("0 still 1");
  });
  it("goes through its speeds, slowest first, starting again after the fastest", () => {
    render(<Harness scene={REMOVE} options={{ speeds: [3] }} />);
    const speed = screen.getByRole("button", { name: "speed" });
    fireEvent.click(speed);
    expect(state()).toBe("0 still 3");
    fireEvent.click(speed);
    expect(state()).toBe("0 still 1");
  });

  describe("working near the viewport", () => {
    beforeEach(() => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor(callback: Watch, options: IntersectionObserverInit) {
            watchers.push({ callback, options });
          }
          observe(): void {}
          disconnect(): void {
            stopped += 1;
          }
        },
      );
    });
    it("draws the scene once the screen comes near, and stops watching for that", () => {
      render(<Harness scene={REMOVE} options={LEFT_OUT} />);
      expect(drawn()).toBe("waiting");
      near(false);
      expect(drawn()).toBe("waiting");
      near();
      expect(drawn()).toBe("drawn at 0.55");
      expect(stopped).toBe(1);
    });
    it("measures how near the screen is against its own document, so a scene in a frame of the page comes near before it is in view", () => {
      render(<Harness scene={REMOVE} options={LEFT_OUT} />);
      const nearing = watchers.find(
        (one) => one.options.rootMargin !== undefined,
      );
      expect(nearing?.options).toEqual({ root: document, rootMargin: NEAR });
      const inView = watchers.find(
        (one) => one.options.threshold !== undefined,
      );
      expect(inView?.options.root).toBeUndefined();
    });
    it("plays when the screen comes into view, stops when it leaves, goes on when it comes back, and stops watching when gone", () => {
      const { unmount } = render(<Harness scene={REMOVE} options={LEFT_OUT} />);
      view();
      expect(state()).toBe("0 playing 1");
      view(false);
      expect(state()).toBe("0 still 1");
      view();
      expect(state()).toBe("0 playing 1");
      unmount();
      expect(stopped).toBe(2);
    });
    it("leaves a scene the reader paused as it is when it comes back into view", () => {
      render(<Harness scene={REMOVE} options={LEFT_OUT} />);
      view();
      fireEvent.click(screen.getByRole("button", { name: "pause" }));
      view(false);
      view();
      expect(state()).toBe("0 still 1");
    });
    it("does not start by itself when told not to, but stops and goes on with the viewport once played", () => {
      render(<Harness scene={REMOVE} options={{ lazy: undefined }} />);
      view();
      expect(state()).toBe("0 still 1");
      fireEvent.click(screen.getByRole("button", { name: "play" }));
      view(false);
      expect(state()).toBe("0 still 1");
      view();
      expect(state()).toBe("0 playing 1");
    });
    it("draws and plays at once when told not to watch the viewport", () => {
      render(<Harness scene={REMOVE} options={{ autoPlay: undefined }} />);
      expect(watchers).toEqual([]);
      expect(drawn()).toBe("drawn at 0.55");
      expect(state()).toBe("0 playing 1");
    });
    it("leaves a paused scene where it is when it starts or stops watching the viewport, either way", () => {
      const { rerender } = render(
        <Harness scene={REMOVE} options={LEFT_OUT} />,
      );
      near();
      view();
      fireEvent.click(screen.getByRole("button", { name: "next" }));
      const paused = state();
      expect(paused).toMatch(/^[1-9]\d* still 1$/);
      rerender(<Harness scene={REMOVE} options={{ autoPlay: undefined }} />);
      expect(state()).toBe(paused);
      rerender(<Harness scene={REMOVE} options={LEFT_OUT} />);
      view();
      expect(state()).toBe(paused);
      expect(drawn()).not.toBe("waiting");
    });
    it("does not lay a scene drawn at once out afresh, nor start it again, when it starts watching the viewport", () => {
      const { rerender } = render(
        <Harness scene={REMOVE} options={{ autoPlay: undefined }} />,
      );
      fireEvent.click(screen.getByRole("button", { name: "next" }));
      const paused = state();
      rerender(<Harness scene={REMOVE} options={LEFT_OUT} />);
      expect(drawn()).not.toBe("waiting");
      near();
      view();
      expect(state()).toBe(paused);
    });
    it("goes on with a scene the viewport stopped once it stops watching the viewport", () => {
      const { rerender } = render(
        <Harness scene={REMOVE} options={LEFT_OUT} />,
      );
      near();
      view();
      view(false);
      expect(state()).toBe("0 still 1");
      rerender(<Harness scene={REMOVE} options={{ autoPlay: undefined }} />);
      expect(state()).toBe("0 playing 1");
    });
    it("starts a scene in view once it is told it may start by itself, as a slide of a deck is when it comes up", () => {
      const { rerender } = render(
        <Harness scene={REMOVE} options={{ lazy: undefined }} />,
      );
      near();
      view();
      expect(state()).toBe("0 still 1");
      rerender(<Harness scene={REMOVE} options={LEFT_OUT} />);
      view();
      expect(state()).toBe("0 playing 1");
    });
    it("measures against the browser's viewport where the browser cannot measure against a document", () => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor(callback: Watch, options: IntersectionObserverInit) {
            if (options.root !== undefined) {
              throw new TypeError("root is not an Element");
            }
            watchers.push({ callback, options });
          }
          observe(): void {}
          disconnect(): void {}
        },
      );
      render(<Harness scene={REMOVE} options={LEFT_OUT} />);
      expect(
        watchers.find((one) => one.options.rootMargin !== undefined)?.options,
      ).toEqual({ rootMargin: NEAR });
      near();
      expect(drawn()).toBe("drawn at 0.55");
    });
    it("draws at once when told to stop watching the viewport before the screen came near", () => {
      const { rerender } = render(
        <Harness scene={REMOVE} options={LEFT_OUT} />,
      );
      expect(drawn()).toBe("waiting");
      rerender(<Harness scene={REMOVE} options={{ autoPlay: undefined }} />);
      expect(drawn()).toBe("drawn at 0.55");
    });
  });
  describe("starting by itself, without watching the viewport", () => {
    it("starts once it is told it may, though it was first told not to", () => {
      const { rerender } = render(<Harness scene={REMOVE} />);
      expect(state()).toBe("0 still 1");
      rerender(<Harness scene={REMOVE} options={{ autoPlay: undefined }} />);
      expect(state()).toBe("0 playing 1");
    });
    it("starts again each time it is told it may after it was told not to, and not while it stays so", () => {
      const options: UseMotionOptions = { autoPlay: undefined };
      const { rerender } = render(<Harness scene={REMOVE} options={options} />);
      fireEvent.click(screen.getByRole("button", { name: "pause" }));
      rerender(
        <Harness scene={REMOVE} options={{ ...options, speeds: [3] }} />,
      );
      expect(state()).toBe("0 still 1");
      rerender(<Harness scene={REMOVE} />);
      expect(state()).toBe("0 still 1");
      rerender(<Harness scene={REMOVE} options={options} />);
      expect(state()).toBe("0 playing 1");
    });
  });
  it("draws and plays at once where the browser cannot watch the viewport", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Harness scene={REMOVE} options={LEFT_OUT} />);
    expect(drawn()).toBe("drawn at 0.55");
    expect(state()).toBe("0 playing 1");
  });
  it("shows every step as a cut to its end for a reader who asked for reduced motion, and still plays", () => {
    still = true;
    render(<Harness scene={REMOVE} options={{ autoPlay: undefined }} />);
    expect(drawn()).toBe("drawn at 1");
    expect(state()).toBe("0 playing 1");
    cleanup();
    render(<Harness scene={REMOVE} options={{ reducedMotion: false }} />);
    expect(drawn()).toBe("drawn at 0.55");
    cleanup();
    still = false;
    render(<Harness scene={REMOVE} options={{ reducedMotion: true }} />);
    expect(drawn()).toBe("drawn at 1");
  });
  it("says whether it plays as cuts, whoever decided it", () => {
    still = true;
    render(<Harness scene={REMOVE} />);
    expect(screen.getByTestId("motion").textContent).toBe("cuts");
    cleanup();
    render(<Harness scene={REMOVE} options={{ reducedMotion: false }} />);
    expect(screen.getByTestId("motion").textContent).toBe("full");
  });

  describe("the end of a scene", () => {
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: [
          "requestAnimationFrame",
          "cancelAnimationFrame",
          "performance",
        ],
      });
    });
    it("plays a scene that played once from its start again once it is told it may start by itself after it was told not to, and says it ended once each time, at its end", () => {
      const onEnd = vi.fn();
      const { rerender } = render(
        <Harness scene={ONCE} options={{ autoPlay: undefined, onEnd }} />,
      );
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      expect(onEnd).toHaveBeenCalledTimes(1);
      expect(state()).toMatch(/^[1-9]\d* still 1$/);
      rerender(<Harness scene={ONCE} options={{ onEnd }} />);
      rerender(
        <Harness scene={ONCE} options={{ autoPlay: undefined, onEnd }} />,
      );
      expect(state()).toBe("0 playing 1");
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(onEnd).toHaveBeenCalledTimes(1);
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      expect(onEnd).toHaveBeenCalledTimes(2);
    });
    it("goes on from where the reader put a scene that had ended, when it is told again it may start by itself", () => {
      const onEnd = vi.fn();
      const { rerender } = render(
        <Harness scene={ONCE} options={{ autoPlay: undefined, onEnd }} />,
      );
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      fireEvent.click(screen.getByRole("button", { name: "next" }));
      const put = state();
      rerender(<Harness scene={ONCE} options={{ onEnd }} />);
      rerender(
        <Harness scene={ONCE} options={{ autoPlay: undefined, onEnd }} />,
      );
      expect(state()).toBe(put?.replace("still", "playing"));
    });
    it("starts a scene again at its end, and says it ended", () => {
      const onEnd = vi.fn();
      render(<Harness scene={REMOVE} options={{ onEnd }} />);
      fireEvent.click(screen.getByRole("button", { name: "play" }));
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      expect(onEnd).toHaveBeenCalled();
      expect(state()).toContain("playing");
    });
    it("stops a scene that does not loop on its last moment, and says it ended", () => {
      const onEnd = vi.fn();
      render(<Harness scene={ONCE} options={{ onEnd }} />);
      fireEvent.click(screen.getByRole("button", { name: "play" }));
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      expect(onEnd).toHaveBeenCalledTimes(1);
      expect(state()).toBe("2 still 1");
    });
    it("plays once or again as the application says, whatever the cast says", () => {
      render(<Harness scene={REMOVE} options={{ loop: false }} />);
      expect(screen.getByRole("button", { name: "once" })).toBeDefined();
      fireEvent.click(screen.getByRole("button", { name: "play" }));
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      expect(state()).toBe("2 still 1");
      cleanup();
      render(<Harness scene={ONCE} options={{ loop: true }} />);
      fireEvent.click(screen.getByRole("button", { name: "play" }));
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      expect(state()).toContain("playing");
    });
    it("lets the reader's choice win, even while the scene plays", () => {
      render(<Harness scene={REMOVE} />);
      fireEvent.click(screen.getByRole("button", { name: "play" }));
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      fireEvent.click(screen.getByRole("button", { name: "loops" }));
      act(() => {
        vi.advanceTimersByTime(9000);
      });
      expect(state()).toBe("2 still 1");
    });
  });

  describe("frames the scene does not find", () => {
    const LOOSE: Scene = {
      id: "loose",
      title: "Loose",
      steps: [
        { frame: "bare", type: true, hold: 200 },
        { do: "tap", on: ".nowhere" },
        { do: "drag" },
        { frame: "absent", hold: 200 },
      ],
    };
    it("plays over a frame with no line and no code, aims at the frame itself when a target is not in it, and shows the screen for a frame that is not there", () => {
      render(
        <MotionScene scene={LOOSE} autoPlay={false} lazy={false}>
          <MotionScene.Frame name="bare">
            <p>Nothing to type in.</p>
          </MotionScene.Frame>
        </MotionScene>,
      );
      const figure = document.querySelector(".motion-figure") as HTMLElement;
      expect(figure.querySelector(".mo-code")?.textContent).toBe("");
      const next = screen.getByRole("button", { name: "Next frame" });
      const bar = figure.querySelector(".mo-tl") as HTMLElement;
      fireEvent.pointerDown(bar, { clientX: 0, buttons: 1 });
      bar.getBoundingClientRect = () =>
        ({ left: 0, width: 100 }) as unknown as DOMRect;
      fireEvent.pointerMove(bar, { clientX: 45, buttons: 1 });
      expect(figure.querySelector(".mo-layer .mo-touch")).not.toBeNull();
      // A move with no button held is no scrub.
      fireEvent.pointerMove(bar, { clientX: 90, buttons: 0 });
      expect(figure.querySelector(".mo-layer .mo-touch")).not.toBeNull();
      fireEvent.pointerMove(bar, { clientX: 70, buttons: 1 });
      expect(figure.querySelector(".mo-layer .mo-tail")).not.toBeNull();
      fireEvent.click(next);
      expect(figure.querySelector(".mo-name")?.textContent).toBe("absent");
    });
  });

  it("goes on only for a press on a step that waits, and leaves other presses alone", () => {
    render(
      <MotionScene
        scene={REMOVE}
        profile={PROFILE}
        autoPlay={false}
        lazy={false}
      >
        {frames}
      </MotionScene>,
    );
    fireEvent.click(
      document.querySelector("[data-current] .tasks-head") as HTMLElement,
    );
    expect(screen.getByRole("button", { name: "Play" })).toBeDefined();
  });
});
