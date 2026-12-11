import type { Scene } from "@canonical/motion-control/cast";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type UseMotionOptions,
  type UseMotionResult,
  useMotion,
} from "../hooks/index.js";
import { frames, REMOVE } from "../testing/fixtures.js";
import Provider from "./Provider.js";

/** How many times a figure has drawn, to see what makes it draw again. */
let draws = 0;

/** A figure made with the hook, that says how its scene is drawn and whether it plays. */
const Figure = ({ options }: { options?: UseMotionOptions }) => {
  draws += 1;
  const motion = useMotion(REMOVE, { autoPlay: false, ...options });
  return (
    <div>
      <div ref={motion.screenRef}>{frames}</div>
      <div ref={motion.layerRef} />
      <output data-testid="drawn">
        {motion.moment
          ? `drawn at ${motion.moment.fade}, ${motion.playing ? "playing" : "still"}`
          : "waiting"}
      </output>
    </div>
  );
};
const readDrawn = (): string | null => screen.getByTestId("drawn").textContent;
const readAllDrawn = (): (string | null)[] =>
  screen.getAllByTestId("drawn").map((one) => one.textContent);

type Told = [id: string, scene: Scene, motion: UseMotionResult | null];

beforeEach(() => {
  draws = 0;
  // A viewport that never says what is in it: a scene that watches it is never drawn.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("MotionProvider", () => {
  describe("defaults", () => {
    it("leaves every scene as it would be without it when it says nothing", () => {
      render(
        <Provider>
          <Figure />
        </Provider>,
      );
      expect(readDrawn()).toBe("waiting");
    });
    it("hands every scene below whether to watch the viewport and whether to play as cuts", () => {
      render(
        <Provider lazy={false} reducedMotion>
          <Figure />
          <Figure />
        </Provider>,
      );
      expect(readAllDrawn()).toEqual([
        "drawn at 1, still",
        "drawn at 1, still",
      ]);
    });
    it("lets a scene's own props win", () => {
      render(
        <Provider lazy={false} reducedMotion>
          <Figure options={{ reducedMotion: false }} />
        </Provider>,
      );
      expect(readDrawn()).toBe("drawn at 0.55, still");
    });
    it("hands every scene below whether to start by itself, and lets a scene's own prop win", () => {
      render(
        <Provider lazy={false} autoPlay={false}>
          <Figure options={{ autoPlay: undefined }} />
          <Figure options={{ autoPlay: true }} />
        </Provider>,
      );
      expect(readAllDrawn()).toEqual([
        "drawn at 0.55, still",
        "drawn at 0.55, playing",
      ]);
    });
    it("takes what it leaves out from a provider round it", () => {
      render(
        <Provider lazy={false} reducedMotion>
          <Provider reducedMotion={false}>
            <Figure />
          </Provider>
        </Provider>,
      );
      expect(readDrawn()).toBe("drawn at 0.55, still");
    });
  });

  describe("force", () => {
    it("wins over a scene's own props", () => {
      render(
        <Provider force lazy={false} reducedMotion>
          <Figure options={{ lazy: true, reducedMotion: false }} />
        </Provider>,
      );
      expect(readDrawn()).toBe("drawn at 1, still");
    });
    it("keeps a scene that would start by itself from ever starting its clock, until it is told to play", () => {
      const frame = vi.spyOn(globalThis, "requestAnimationFrame");
      const told: Told[] = [];
      render(
        <Provider
          force
          lazy={false}
          autoPlay={false}
          onMotion={(...args) => told.push(args)}
        >
          <Figure options={{ autoPlay: true }} />
        </Provider>,
      );
      expect(readDrawn()).toBe("drawn at 0.55, still");
      expect(frame).not.toHaveBeenCalled();
      act(() => told.at(-1)?.[2]?.play());
      expect(readDrawn()).toBe("drawn at 0.55, playing");
      expect(frame).toHaveBeenCalled();
      frame.mockRestore();
    });
    it("forces only what it sets, and leaves the rest to the scene", () => {
      render(
        <Provider force reducedMotion>
          <Figure options={{ lazy: false, reducedMotion: false }} />
        </Provider>,
      );
      expect(readDrawn()).toBe("drawn at 1, still");
    });
    it("reaches through a provider inside it, whether or not that one forces", () => {
      render(
        <Provider force lazy={false} reducedMotion>
          <Provider reducedMotion={false}>
            <Figure />
          </Provider>
          <Provider force reducedMotion={false}>
            <Figure />
          </Provider>
        </Provider>,
      );
      expect(readAllDrawn()).toEqual([
        "drawn at 1, still",
        "drawn at 1, still",
      ]);
    });
  });

  describe("onMotion", () => {
    it("tells of each scene once it is laid out, and again as it moves", () => {
      const told: Told[] = [];
      render(
        <Provider lazy={false} onMotion={(...args) => told.push(args)}>
          <Figure />
        </Provider>,
      );
      const [id, scene, motion] = told.at(-1) ?? [];
      expect(id).toEqual(expect.any(String));
      expect(scene).toBe(REMOVE);
      expect(motion?.timeline?.steps).toEqual(REMOVE.steps);
      expect(motion?.playing).toBe(false);
      act(() => motion?.play());
      expect(readDrawn()).toBe("drawn at 0.55, playing");
      expect(told.at(-1)?.[2]?.playing).toBe(true);
      expect(told.at(-1)?.[0]).toBe(id);
    });
    it("is not called for a scene that is not laid out yet, but is told when it goes", () => {
      const onMotion = vi.fn();
      const { unmount } = render(
        <Provider onMotion={onMotion}>
          <Figure />
        </Provider>,
      );
      expect(onMotion).not.toHaveBeenCalled();
      unmount();
      expect(onMotion).toHaveBeenCalledWith(expect.any(String), REMOVE, null);
    });
    it("tells of two uses of one cast as two scenes, and of each one going", () => {
      const told: Told[] = [];
      const { rerender } = render(
        <Provider lazy={false} onMotion={(...args) => told.push(args)}>
          <Figure />
          <Figure />
        </Provider>,
      );
      const ids = [...new Set(told.map(([id]) => id))];
      expect(ids).toHaveLength(2);
      told.length = 0;
      rerender(
        <Provider lazy={false} onMotion={(...args) => told.push(args)}>
          <Figure />
        </Provider>,
      );
      expect(told).toEqual([[ids[1], REMOVE, null]]);
    });
    it("tells the provider round it too, after its own listener", () => {
      const order: string[] = [];
      render(
        <Provider onMotion={(_id, scene) => order.push(`outer ${scene.id}`)}>
          <Provider
            lazy={false}
            onMotion={(_id, scene) => order.push(`inner ${scene.id}`)}
          >
            <Figure />
          </Provider>
        </Provider>,
      );
      expect(order.slice(0, 2)).toEqual(["inner remove", "outer remove"]);
    });
    it("calls the listener of the latest render, without drawing the scenes again when it changes", () => {
      const first = vi.fn();
      const second = vi.fn();
      const figure = <Figure />;
      const { rerender } = render(
        <Provider lazy={false} onMotion={first}>
          {figure}
        </Provider>,
      );
      const before = draws;
      rerender(
        <Provider lazy={false} onMotion={second}>
          {figure}
        </Provider>,
      );
      expect(draws).toBe(before);
      const motion = first.mock.calls.at(-1)?.[2] as UseMotionResult;
      act(() => motion.play());
      expect(second).toHaveBeenCalled();
      expect(first.mock.calls.every(([, , one]) => one?.playing !== true)).toBe(
        true,
      );
    });
    it("settles when the listener sets state, written inline", () => {
      const Page = () => {
        const [count, setCount] = useState(0);
        return (
          <Provider
            lazy={false}
            onMotion={(_id, _scene, motion) => {
              if (motion) setCount((one) => one + 1);
            }}
          >
            <span data-testid="count">{count}</span>
            <Figure />
          </Provider>
        );
      };
      render(<Page />);
      const settled = screen.getByTestId("count").textContent;
      expect(Number(settled)).toBeGreaterThan(0);
      expect(Number(settled)).toBeLessThan(5);
      expect(draws).toBeLessThan(10);
    });
  });
});
