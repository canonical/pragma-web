import announceHeight from "./announceHeight.js";
import collectFrames from "./collectFrames.js";
import { IN_VIEW, NEAR, REDUCED_MOTION, REFIT_DELAY } from "./constants.js";
import installStateRules from "./installStateRules.js";
import mergeProfile from "./mergeProfile.js";
import Player from "./Player.js";
import renderLegend from "./renderLegend.js";
import type { Frames, MountOptions } from "./types.js";

/** What `mountScenes` gives back: the players, the frames, and two ways to look at them from outside. */
export interface Mounted {
  /** One player per scene, in order. */
  players: Player[];
  /** The frames the players draw from. */
  frames: Frames;
  /** Pauses a scene and shows one of its steps at a fraction of its duration. */
  pose: (sceneId: string, step: number, progress: number) => void;
  /** Lists every frame a scene names that does not exist, and every target that matches nothing. */
  audit: () => string[];
  /** Stops every scene, takes the figures off the page, and stops listening to the window and the viewport. */
  destroy: () => void;
}

/**
 * Puts every scene on the page, each as a figure that plays while in view.
 *
 * @param options - The scenes, where to put them, and what the page says about its frames.
 * @returns The players and the frames, with `pose` to show any moment and `audit` to find what is missing.
 * @throws When `pose` is asked for a scene that is not there.
 * @note Impure: it builds elements, listens to the window, and starts clocks.
 */
export default function mountScenes(options: MountOptions): Mounted {
  const profile = mergeProfile(options.profile);
  const frames = options.frames ?? collectFrames(document, [], profile);
  if (options.legend) renderLegend(options.legend);
  installStateRules(document);
  options.into.classList.add("mo-out");
  // Near the viewport only, where the browser can say what is near it; everywhere at once otherwise.
  const lazy =
    options.lazy !== false && typeof IntersectionObserver === "function";
  const reducedMotion =
    options.reducedMotion ??
    (typeof matchMedia === "function" && matchMedia(REDUCED_MOTION).matches);
  const players = options.scenes.map(
    (scene) =>
      new Player(scene, options.into, {
        frames,
        profile,
        title: options.title,
        speeds: options.speeds,
        show: options.show,
        keys: options.keys,
        outline: options.outline,
        practice: options.practice,
        loop: options.loop,
        reducedMotion,
        deferred: lazy,
        onStep: (index) => options.onStep?.(scene.id, index),
        onEnd: () => options.onEnd?.(scene.id),
      }),
  );
  // One scene alone: the one asked for, or the one the address names.
  const choose = (): void => {
    const id = options.solo ?? location.hash.slice(1);
    const one = players.find((player) => player.scene.id === id);
    document.documentElement.classList.toggle("mo-solo", one !== undefined);
    for (const player of players) {
      player.root.classList.toggle("mo-one", player === one);
    }
  };
  addEventListener("hashchange", choose);
  choose();
  const refit = (): void => {
    // A figure not yet prepared fits when it is.
    for (const player of players.filter((one) => one.prepared)) {
      player.fit();
      player.poseAt(player.clock);
    }
  };
  void document.fonts.ready.then(refit);
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const resized = (): void => {
    clearTimeout(waiting);
    waiting = setTimeout(refit, REFIT_DELAY);
  };
  addEventListener("resize", resized);
  if (options.embedded) announceHeight(document.documentElement);
  const autoplay = options.autoplay !== false;
  const observers: IntersectionObserver[] = [];
  if (lazy) {
    const playerOf = (entry: IntersectionObserverEntry): Player | undefined =>
      players.find((one) => one.root === entry.target);
    // A figure draws its frames once it comes near the viewport, and is not watched for that again.
    const watchNear = (
      within: IntersectionObserverInit,
    ): IntersectionObserver => {
      const watching = new IntersectionObserver(
        (entries) => {
          for (const entry of entries.filter((one) => one.isIntersecting)) {
            playerOf(entry)?.prepare();
            watching.unobserve(entry.target);
          }
        },
        { ...within, rootMargin: NEAR },
      );
      return watching;
    };
    // Near is measured against the figure's own document: against the browser's viewport, a page in a frame of
    // another is cut off at that frame's edge, and a figure comes near only once it is in view. An embedded
    // page is as tall as its content, so all of it is in its own frame at once: there, and where the browser
    // cannot measure against a document, near is measured against the browser's viewport.
    let near: IntersectionObserver;
    try {
      near = watchNear(
        options.embedded ? {} : { root: options.into.ownerDocument },
      );
    } catch {
      near = watchNear({});
    }
    // Its clock runs while it is in view: it starts by itself the first time, and after that goes on only if
    // leaving the viewport stopped it, so a scene the reader paused stays paused.
    const started = new Set<Player>();
    const view = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const player = playerOf(entry);
          if (player === undefined) continue;
          if (!entry.isIntersecting) player.suspend();
          else if (autoplay && !started.has(player)) player.play();
          else player.resume();
          if (entry.isIntersecting) started.add(player);
        }
      },
      { threshold: IN_VIEW },
    );
    for (const player of players) {
      near.observe(player.root);
      view.observe(player.root);
    }
    observers.push(near, view);
  } else if (autoplay) {
    for (const player of players) player.play();
  }
  return {
    players,
    frames,
    pose: (sceneId, step, progress) => {
      const player = players.find((one) => one.scene.id === sceneId);
      if (player === undefined) {
        throw new Error(`motion: no scene is named ${sceneId}.`);
      }
      player.pause();
      player.pose(step, progress);
    },
    audit: () => players.flatMap((player) => player.audit()),
    destroy: () => {
      removeEventListener("hashchange", choose);
      removeEventListener("resize", resized);
      clearTimeout(waiting);
      for (const observer of observers) observer.disconnect();
      for (const player of players) player.destroy();
      players.length = 0;
    },
  };
}
