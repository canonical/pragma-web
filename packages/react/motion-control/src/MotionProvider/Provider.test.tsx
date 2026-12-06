import type { Scene } from "@canonical/motion-control/cast";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseMotionOptions, useMotion } from "../hooks/index.js";
import { frames, REMOVE } from "../testing/fixtures.js";
import Provider from "./Provider.js";

/** A figure made with the hook, that says how its scene is drawn and whether it plays. */
const Figure = ({ options }: { options?: UseMotionOptions }) => {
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

beforeEach(() => {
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
      expect(
        screen.getAllByTestId("drawn").map((one) => one.textContent),
      ).toEqual(["drawn at 1, still", "drawn at 1, still"]);
    });
    it("lets a scene's own props win", () => {
      render(
        <Provider lazy={false} reducedMotion>
          <Figure options={{ reducedMotion: false }} />
        </Provider>,
      );
      expect(readDrawn()).toBe("drawn at 0.55, still");
    });
    it("takes what it leaves out from a provider round it", () => {
      const onMotion = vi.fn();
      render(
        <Provider lazy={false} reducedMotion onMotion={onMotion}>
          <Provider reducedMotion={false}>
            <Figure />
          </Provider>
        </Provider>,
      );
      expect(readDrawn()).toBe("drawn at 0.55, still");
      expect(onMotion).toHaveBeenCalled();
    });
  });

  describe("onMotion", () => {
    it("hands over each scene once it is laid out, and again as it moves", () => {
      const seen: [Scene, ReturnType<typeof useMotion>][] = [];
      render(
        <Provider
          lazy={false}
          onMotion={(scene, motion) => seen.push([scene, motion])}
        >
          <Figure />
        </Provider>,
      );
      const [scene, motion] = seen.at(-1) ?? [];
      expect(scene).toBe(REMOVE);
      expect(motion?.timeline?.steps).toEqual(REMOVE.steps);
      expect(motion?.playing).toBe(false);
      act(() => motion?.play());
      expect(readDrawn()).toBe("drawn at 0.55, playing");
      expect(seen.at(-1)?.[1].playing).toBe(true);
    });
    it("is not called for a scene that is not laid out yet", () => {
      const onMotion = vi.fn();
      render(
        <Provider onMotion={onMotion}>
          <Figure />
        </Provider>,
      );
      expect(onMotion).not.toHaveBeenCalled();
    });
  });
});
