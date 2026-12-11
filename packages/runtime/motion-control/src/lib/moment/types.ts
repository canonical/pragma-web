import type { ActionStep } from "../cast/index.js";
import type { Timeline } from "../timeline/index.js";

/** What a page would show as hovered, pressed and focused at one moment of a scene. */
export interface States {
  /** The selector of what the pointer is over. */
  hover?: string;
  /** The selector of what is being pressed. */
  active?: string;
  /** Where the focus is: the line words are typed into, or the target of a press. */
  focus?: { line: true } | { on: string };
  /** The selectors of everything pressed so far: a link among them has been followed. */
  visited: string[];
}

/** A point in the layer the symbols are drawn in, with the layer's size. */
export interface Place {
  /** From the layer's left edge, in pixels. */
  x: number;
  /** From the layer's top edge, in pixels. */
  y: number;
  /** The layer's width, in pixels. */
  width: number;
  /** The layer's height, in pixels. */
  height: number;
}

/** What a step aims at: an element of the frame in view, and where on it. */
export type Aim = Pick<ActionStep, "on" | "at">;

/**
 * Says where an aim lands in the layer. With no element named, or none found, the aim is the screen itself.
 * The second argument is where on the element to land when the aim does not say.
 */
export type Measure = (aim: Aim, fallback?: [number, number]) => Place;

/** One symbol drawn over the frame at one moment. Positions are in the layer, in pixels. */
export type Sprite =
  | {
      kind: "touch";
      x: number;
      y: number;
      /** Whether the finger is down. */
      down: boolean;
      opacity?: number;
      scale?: number;
      /** For a hold: how much of the ring round the finger is filled, from 0 to 100. */
      arc?: number;
    }
  | {
      kind: "ring";
      x: number;
      y: number;
      /** The small ring of a click, as against the ring of a tap. */
      small: boolean;
      opacity: number;
      scale: number;
    }
  | {
      kind: "tail";
      x: number;
      y: number;
      /** How long the trail is, in pixels. */
      length: number;
      /** Whether it runs up and down, as against sideways. */
      vertical: boolean;
      /** Whether it fades towards its start, as against its end. */
      reverse: boolean;
    }
  | { kind: "pointer"; x: number; y: number }
  | {
      kind: "wheel";
      x: number;
      y: number;
      /** How far the mark inside the wheel is moved, in pixels. */
      turn: number;
    }
  | { kind: "key"; label: string; down: boolean; opacity: number }
  | {
      kind: "keys";
      /**
       * The named keys pressed one after another up to this moment, oldest first: the run a sign shows, so a
       * key pressed a moment ago can still be read while the next one comes.
       */
      caps: KeyCap[];
    };

/** One key of a run of keys, as strong as it is shown. */
export interface KeyCap {
  /** The key's name, as the step gives it. */
  label: string;
  /** Whether it is being pressed now. */
  down: boolean;
  /** How strongly it shows, from 0 to 1. */
  opacity: number;
}

/** One change a step makes to the frame itself at one moment. */
export type Effect =
  | {
      kind: "carry";
      /** What the finger is on; what is carried is the profile's to say, from there. */
      aim: Aim;
      /** How far it is carried sideways, in pixels. */
      dx: number;
      /** How much of it still shows, when a deep slide fades it. */
      opacity?: number;
    }
  | {
      kind: "roll";
      /** A selector for what rolls. */
      selector: string;
      /** How far it has moved, in pixels; negative is up. */
      dy: number;
    };

/**
 * One thing done to the frame's line at one moment: words arriving, a letter taken back, or a key pressed
 * earlier that left the line as it was. A step with words of its own types them at the end of what the line
 * holds; a step with none types the frame's own words into an empty line.
 */
export interface Typing {
  /** The words, when the step brings its own; the frame's own words otherwise. */
  text?: string;
  /** How much of the words has arrived, from 0 to 1. */
  shown: number;
  /** How many letters a key takes back from the end of what the line holds, in place of typing any. */
  erase?: number;
  /** The name of a key pressed on the frame earlier, which the strip of keystrokes shows by its sign. */
  key?: string;
}

/** What the panel beside the screen reads at one moment. */
export interface Strip {
  /** The short code of the frame in view. */
  code: string;
  /** The name of the frame in view. */
  name: string;
  /** The chapter, or the count of steps. */
  count: string;
  /** The caption. */
  say: string;
  /** The name of the interaction. */
  pattern: string;
  /** How strongly the interaction's name shows, from 0 to 1. */
  patternOpacity: number;
}

/** Everything a scene shows at one moment, as data: what to draw, and nothing drawn. */
export interface Moment {
  /** The step in view. */
  index: number;
  /** How far into it, from 0 to 1. */
  progress: number;
  /** The time, in milliseconds from the start of the scene. */
  time: number;
  /** The name of the frame in view. */
  frame: string;
  /**
   * How strongly the frame shows, from 0 to 1: a frame comes to full strength just after a cut, unless its step
   * says `cut: "none"` or the moment is described for reduced motion.
   */
  fade: number;
  /** Words arriving in the frame's line, in the order they are written: the frame's own, then the step's. */
  typing: Typing[];
  /** The symbols over the frame, in the order they are drawn. */
  sprites: Sprite[];
  /** What the step changes in the frame itself. */
  effects: Effect[];
  /** What is hovered, pressed, focused and visited. */
  states: States;
  /** The selector of what a click or a tap in view has pressed, from the press to the end of the step. */
  pressed?: string;
  /** What the panel reads. */
  strip: Strip;
}

/** What describing a moment needs to know about the page the scene is drawn on. */
export interface MomentContext {
  /** The scene laid out in time. */
  timeline: Timeline;
  /** Where an aim lands in the layer. */
  measure: Measure;
  /** Whether the frame's text runs from right to left. */
  rightToLeft: boolean;
  /** The code and the name the panel shows for a frame, by the frame's name. */
  label: (frameName: string) => { code: string; name: string };
  /** The selectors of what rolls on a scroll by touch and by wheel, when a step names none. */
  scroll: { touch: string; wheel: string };
  /**
   * Whether the reader asked for reduced motion. Each step is then shown as it ends, a cut to its end state:
   * nothing travels or fades, words arrive whole, and the symbol of an interaction stands still at its target.
   * Full motion when left out.
   */
  reduced?: boolean;
}
