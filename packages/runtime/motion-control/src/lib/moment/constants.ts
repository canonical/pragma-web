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

/** The keys that take back the letter before the end of the line, by their name in lower case. */
export const ERASING_KEYS: readonly string[] = ["backspace"];

/** How long a frame takes to come to full strength after a cut, in milliseconds. */
export const CUT_FADE = 160;

/** How long the name of an interaction takes to fade once its frame has come, in milliseconds. */
export const PATTERN_FADE = 350;

/** How far a scroll moves its content when a step does not say, in pixels; negative moves it up. */
export const DEFAULT_SCROLL = -140;
