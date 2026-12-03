import type { Scene } from "@canonical/motion-control/cast";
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
  const motion = useMotion(scene, options);
  return (
    <div>
      <div ref={motion.screenRef} data-testid="screen">
        {frames}
      </div>
      <div ref={motion.layerRef} />
      <output data-testid="state">
        {`${motion.position.index} ${motion.playing ? "playing" : "still"} ${motion.speed}`}
      </output>
      <button type="button" onClick={motion.play}>
        play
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

let watching: ((entries: { isIntersecting: boolean }[]) => void) | undefined;
let stopped: boolean;
let still: boolean;

beforeEach(() => {
  watching = undefined;
  stopped = false;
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

  describe("playing while in view", () => {
    const observe = (): void => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor(callback: typeof watching) {
            watching = callback;
          }
          observe(): void {}
          disconnect(): void {
            stopped = true;
          }
        },
      );
    };
    it("plays when the screen comes into view and stops when it leaves, and stops watching when gone", () => {
      observe();
      const { unmount } = render(<Harness scene={REMOVE} />);
      act(() => watching?.([{ isIntersecting: true }]));
      expect(state()).toBe("0 playing 1");
      act(() => watching?.([{ isIntersecting: false }]));
      expect(state()).toBe("0 still 1");
      unmount();
      expect(stopped).toBe(true);
    });
    it("does not watch when the reader asked for less motion, or the page said not to play", () => {
      observe();
      still = true;
      render(<Harness scene={REMOVE} />);
      expect(watching).toBeUndefined();
      cleanup();
      still = false;
      render(<Harness scene={REMOVE} options={{ autoPlay: false }} />);
      expect(watching).toBeUndefined();
    });
    it("does not watch where the browser cannot", () => {
      render(<Harness scene={REMOVE} />);
      expect(state()).toBe("0 still 1");
    });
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
        <MotionScene scene={LOOSE} autoPlay={false}>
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
      <MotionScene scene={REMOVE} profile={PROFILE} autoPlay={false}>
        {frames}
      </MotionScene>,
    );
    fireEvent.click(
      document.querySelector("[data-current] .tasks-head") as HTMLElement,
    );
    expect(screen.getByRole("button", { name: "Play" })).toBeDefined();
  });
});
