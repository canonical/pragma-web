import type { Scene } from "@canonical/motion-control/cast";
import type {
  KeysMode,
  Outline,
  Profile,
  ProfileOptions,
} from "@canonical/motion-control/dom";
import type { Moment } from "@canonical/motion-control/moment";
import type { Position, Timeline } from "@canonical/motion-control/timeline";
import type { RefObject } from "react";

/** What `useMotion` may be told beside the scene. */
export interface UseMotionOptions {
  /**
   * What the application says about its frames: where typed words go, what rolls on a scroll, what stays in
   * place while it rolls, what a slide carries.
   */
  profile?: ProfileOptions;
  /** The speeds the scene can be played at. Half, as written and double when left out. */
  speeds?: number[];
  /**
   * How keys are shown over the frames. `sign`, when left out: a small sign that words are being typed.
   * `letters`: a strip of keystrokes over the frame's line, with the letters as they arrive and each named
   * key as a cap after them. The stylesheet's `--mo-keys-gap` sets how far over the line it stands.
   */
  keys?: KeysMode;
  /**
   * What is outlined in the frame while a step acts on it: what keys go to, on when left out, and what a click
   * or a tap presses, off when left out.
   */
  outline?: Outline;
  /** Whether a step the scene marks with `practice` waits for the reader to do it on the frame. */
  practice?: boolean;
  /**
   * Whether the scene starts again at its end, whatever its cast says. As the cast says when left out: again,
   * unless it says `"loop": false`. The reader's choice from the menu wins over both.
   */
  loop?: boolean;
  /**
   * Whether the scene starts playing by itself: when it first comes into view, or at once when `lazy` is off.
   * As a `MotionProvider` round the scene says when left out, and it does without one, for a reader who asked
   * for reduced motion too, who sees each step as a cut to its end; a provider that forces it wins over this.
   * An application that would rather such a reader start it themselves passes
   * `autoPlay={!matchMedia("(prefers-reduced-motion: reduce)").matches}`.
   */
  autoPlay?: boolean;
  /**
   * Whether the scene works only near the viewport: it is described and drawn once its screen comes near, and
   * its clock runs only while the screen is in view, pausing when it leaves and going on from there when it
   * comes back. A scene the reader paused stays paused. As a `MotionProvider` round the scene says when left
   * out, and on without one; a provider that forces it wins over this. Where the browser cannot watch the
   * viewport, it is off. Off, the scene is drawn at once and plays wherever it is, as a story or a visual test
   * needs.
   */
  lazy?: boolean;
  /**
   * Whether to play for a reader who asked for reduced motion: every step is then shown as a cut to its end
   * state, and the scene still plays. As a `MotionProvider` round the scene says when left out, and as the
   * reader's `prefers-reduced-motion` says without one; a provider that forces it wins over this.
   */
  reducedMotion?: boolean;
  /** Called when the step in view changes, with its index. */
  onStep?: (index: number) => void;
  /** Called when the scene reaches its end, whether it then starts again or stops. */
  onEnd?: () => void;
}

/** The arguments of `useMotion`: the scene, then what is optional. */
export type UseMotionProps = [scene: Scene, options?: UseMotionOptions];

/** What `useMotion` gives back: where the scene is, what it shows there, and the ways to move it. */
export interface UseMotionResult {
  /** For the element that holds the frames. Each frame is a child that carries `data-frame`. */
  screenRef: RefObject<HTMLDivElement | null>;
  /** For the element laid over the screen, where the symbols are drawn. */
  layerRef: RefObject<HTMLDivElement | null>;
  /** The name of the frame in view. */
  frame: string;
  /** The scene laid out in time, once the frames are on the page. */
  timeline: Timeline | undefined;
  /** The step in view, and how far into it. */
  position: Position;
  /** What the scene shows at that position, once it has been drawn. */
  moment: Moment | undefined;
  /** The profile in force: the application's, over the defaults. */
  profile: Profile;
  /** Whether the scene is playing. */
  playing: boolean;
  /** How many times faster than written the scene plays. */
  speed: number;
  /** The speeds a press of the speed goes through, slowest first. */
  speeds: number[];
  /** Whether the scene starts again at its end. */
  loop: boolean;
  /**
   * Whether the scene plays as cuts, for reduced motion: as a provider that forces it says, else the scene's own
   * option, else a provider's default, else the reader's system.
   */
  reducedMotion: boolean;
  /** The step that waits for the reader to do it themselves, when one does. */
  awaiting: number | undefined;
  /** Starts the clock. */
  play: () => void;
  /** Stops the clock where it is. */
  pause: () => void;
  /** Shows the moment at a time from the start, in milliseconds. */
  seek: (time: number) => void;
  /** Goes to the next (1) or the previous (-1) keyframe, shown settled, and pauses. */
  stepKeyframe: (direction: 1 | -1) => void;
  /** Goes on to the next speed, then round again. */
  cycleSpeed: () => void;
  /** Makes the scene start again at its end, or stop there, from now on. */
  setLoop: (on: boolean) => void;
  /** Tells the hook the reader pressed something on the frame: a step that waited for it goes on. */
  press: (pressed: Element) => void;
}
