import type { Action } from "../cast/index.js";

/** How far into a click the pointer has reached its target and presses it. */
export const CLICK_PRESS = 0.6;

/** How far into a tap the finger is down. */
export const TAP_PRESS = 0.35;

/** How far into a click or a tap the press is let go. */
export const PRESS_RELEASE = 0.8;

/** How far along its way the pointer still counts as over what it is leaving. */
export const HOVER_LEAVES = 0.2;

/** How far along its way the pointer counts as over what it is going to. */
export const HOVER_ARRIVES = 0.8;

/** How far into a key's press a key that takes a letter back has taken it. */
export const KEY_ERASES = 0.45;

/** How far into a key's step the key goes down, and how far it comes back up. */
export const KEY_DOWN = 0.3;
export const KEY_UP = 0.6;

/** How long the keys of a run stay after the last one was pressed, in milliseconds, before they fade. */
export const KEY_LINGER = 1500;

/** How long a run of keys takes to fade, in milliseconds: after its linger, or once a step that is not a key starts. */
export const KEY_RUN_FADE = 400;

/** How much fainter each earlier key of a run is than the one after it, and the faintest any is shown. */
export const KEY_AGE_FADE = 0.35;
export const KEY_FAINTEST = 0.2;

/** How many keys of a run are shown at most, the newest among them. */
export const KEYS_IN_RUN = 4;

/** The keys that take back the letter before the end of the line, by their name in lower case. */
export const ERASING_KEYS: readonly string[] = ["backspace"];

/** How long a frame takes to come to full strength after a cut, in milliseconds. */
export const CUT_FADE = 160;

/**
 * Where each interaction's symbol stands still when the reader asks for reduced motion, as a progress through
 * its step: at its target, at full strength, and pressing where it presses. A tap and a click show their ring
 * half spread, a key is down, and a hold, a slide, a scroll and a move show where they end.
 */
export const SETTLED: Readonly<
  Record<Exclude<Action, "type" | "wait">, number>
> = {
  tap: (TAP_PRESS + PRESS_RELEASE) / 2,
  hold: 1,
  slide: 1,
  drag: 1,
  move: 1,
  click: (CLICK_PRESS + 1) / 2,
  wheel: 1,
  key: (KEY_DOWN + KEY_UP) / 2,
};

/** How long the name of an interaction takes to fade once its frame has come, in milliseconds. */
export const PATTERN_FADE = 350;

/** How far a scroll moves its content when a step does not say, in pixels; negative moves it up. */
export const DEFAULT_SCROLL = -140;
