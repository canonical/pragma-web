/** The kinds of interaction a step can perform, each drawn with its own symbol; `wait` draws nothing. */
export type Action =
  | "tap"
  | "hold"
  | "slide"
  | "drag"
  | "move"
  | "click"
  | "wheel"
  | "key"
  | "type"
  | "wait";

/** What a step of either kind may carry: a caption, and the name of the chapter it opens. */
export interface StepNotes {
  /** One sentence shown under the clip while this step, and the steps after it, play. */
  say?: string;
  /** The name of the part of a clip that starts with this step. */
  chapter?: string;
}

/** A keyframe: shows a frame by its name. */
export interface FrameStep extends StepNotes {
  /** The name of the frame, as the page declares it with `data-frame` or `data-code`. */
  frame: string;
  /** How long the frame stays, in milliseconds, after any typing. */
  hold?: number;
  /** Type the words the frame shows in its line, letter by letter, before holding. */
  type?: boolean;
  /** Typing speed in characters per second. */
  cps?: number;
  /**
   * How the frame comes in. Left out, the screen dips and comes back to full strength in a moment, so a reader
   * sees that the frame changed. `none`: the frame comes in at full strength, for a movement drawn as a run of
   * in-between frames, where a dip at every frame would flicker.
   */
  cut?: "none";
}

/** One interaction on the frame in view. */
export interface ActionStep extends StepNotes {
  /** The kind of interaction. */
  do: Action;
  /** A CSS selector, inside the frame in view, for the element acted on. */
  on?: string;
  /** Where on that element, as two fractions of its width and height. */
  at?: [number, number];
  /** How long the interaction lasts, in milliseconds. */
  ms?: number;
  /** For a slide: towards the start or the end of the line of text. */
  to?: "start" | "end";
  /** For a slide: a little, or all the way. */
  depth?: "short" | "deep";
  /** For a scroll: how far the content moves, in pixels; negative moves it up. */
  dy?: number;
  /** For a scroll: a selector for what rolls, in place of the profile's. */
  move?: string;
  /** For a key: the name on the keycap. */
  k?: string;
  /**
   * For typing: the words to type, at the end of what the frame's line holds. Left out, the frame's own words
   * are typed into an empty line.
   */
  text?: string;
  /** Typing speed in characters per second. */
  cps?: number;
  /**
   * For a tap, a click or a hold: wait for the reader to do it on the frame before going on, where the page
   * plays its scenes for practice.
   */
  practice?: boolean;
}

/** A step either shows a frame or does one interaction. */
export type Step = FrameStep | ActionStep;

/** What a scene shows in the product's own model: a journey, a situation, a requirement. */
export interface About {
  /** The kind of thing, in the product's words. */
  kind: string;
  /** Its name. */
  name: string;
}

/** A cast: a few frames in order, with the interactions that lead from one to the next. */
export interface Scene {
  /** A name for links: lower-case letters, digits and hyphens. */
  id: string;
  /** What the scene shows, as a reader would say it. */
  title: string;
  /** The name of a shell in the profile; `phone` when absent. */
  device?: string;
  /** A longer end-to-end story, 20 to 30 seconds, with chapters. */
  clip?: boolean;
  /** Set to false to stop at the end instead of starting again. */
  loop?: boolean;
  /** What the scene shows in the product's own model. */
  about?: About;
  /** The steps, in order. The first must show a frame. */
  steps: Step[];
}

/** The outcome of checking casts: what cannot be played, and what a reviewer would question. */
export interface CheckResult {
  /** Sentences naming what the player cannot play. */
  errors: string[];
  /** Sentences naming what a reviewer would question. */
  warnings: string[];
}
