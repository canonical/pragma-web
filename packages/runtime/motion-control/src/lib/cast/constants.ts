import type { Action } from "./types.js";

/** The interactions that draw a symbol, each with its name and a description of what is drawn. */
export const SYMBOLS: Record<Exclude<Action, "wait">, [string, string]> = {
  tap: ["Tap", "a finger, down and up"],
  hold: ["Hold", "a finger that stays; the ring fills"],
  slide: ["Slide", "a finger moving sideways, with its trail"],
  drag: ["Scroll by touch", "a finger moving up or down, with its trail"],
  move: ["Pointer", "the mouse"],
  click: ["Click", "the pointer, and a ring at its tip"],
  wheel: ["Wheel", "the pointer, and a wheel that turns"],
  key: ["Key", "a keycap with the key's name"],
  type: ["Typing", "letters arriving in the line"],
};

/** Every value a step's `do` may take. */
export const ACTIONS: Action[] = [
  "tap",
  "hold",
  "slide",
  "drag",
  "move",
  "click",
  "wheel",
  "key",
  "type",
  "wait",
];

/** How long each interaction lasts when its step gives no `ms`, in milliseconds. */
export const DURATIONS: Record<Exclude<Action, "type">, number> = {
  tap: 650,
  hold: 1000,
  slide: 950,
  drag: 1050,
  move: 600,
  click: 850,
  wheel: 1050,
  key: 750,
  wait: 500,
};

/** How long a frame stays when its step gives no `hold`, in milliseconds. */
export const DEFAULT_HOLD = 900;

/** How many characters a typed line is taken to have when its length is not known. */
export const DEFAULT_CHARS = 12;

/** Typing speed when a step gives no `cps`, in characters per second. */
export const DEFAULT_CPS = 14;

/** The shortest time typing takes, in milliseconds, so that a short word is still seen arriving. */
export const MIN_TYPING = 400;

/** The longest caption that still reads at a glance, in characters. */
export const MAX_CAPTION = 90;

/** How long a scene and a clip are meant to last, as lower and upper bounds in milliseconds. */
export const LIMITS: Record<"scene" | "clip", [number, number]> = {
  scene: [2000, 10000],
  clip: [20000, 30000],
};
