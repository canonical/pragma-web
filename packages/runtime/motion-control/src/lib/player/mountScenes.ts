import announceHeight from "./announceHeight.js";
import collectFrames from "./collectFrames.js";
import { IN_VIEW, REDUCED_MOTION, REFIT_DELAY } from "./constants.js";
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
  /** Stops every scene, takes the figures off the page, and stops listening to the window. */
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
    for (const player of players) {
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
  let watcher: IntersectionObserver | undefined;
  if (options.autoplay !== false) {
    watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const player = players.find((one) => one.root === entry.target);
          if (entry.isIntersecting) player?.play();
          else player?.pause();
        }
      },
      { threshold: IN_VIEW },
    );
    for (const player of players) watcher.observe(player.root);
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
      watcher?.disconnect();
      for (const player of players) player.destroy();
      players.length = 0;
    },
  };
}
