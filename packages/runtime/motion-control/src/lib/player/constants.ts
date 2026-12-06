/** The mouse pointer, drawn in the interaction layer's own colour with an edge in the ground's colour. */
export const POINTER_SVG =
  '<svg viewBox="0 0 18 26" width="18" height="26" aria-hidden="true"><path d="M1.5 1.5v19l4.6-4.3 3.3 7.6 3-1.3-3.3-7.5h6.4z" fill="var(--mo, #6a35e8)" stroke="var(--mo-paper, #fff)" stroke-width="1.5" stroke-linejoin="round"/></svg>';

/** The ring that fills while a finger holds. Its dash array is set to the part that is full. */
export const ARC_SVG =
  '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" pathLength="100" stroke-dasharray="0 100"/></svg>';

/** The type of the message an embedded page posts to say how tall its content is. */
export const HEIGHT_MESSAGE = "motion:height";

/** The type of the message an embedding page posts to ask an embedded page for its height. */
export const MEASURE_MESSAGE = "motion:measure";

/** The readings the time goes through when pressed, in order; the first is the one shown at the start. */
export const TIME_MODES = ["elapsed", "total", "remaining"] as const;

/** What the play button shows while the scene is still: a press plays it. A drawing, so it is the same size on every system. */
export const PLAY_SIGN =
  '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1 0.5 7.5 4 1 7.5z"/></svg>';

/** What the play button shows while the scene plays: a press stops it. */
export const PAUSE_SIGN =
  '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1 0.5h2v7H1zM5 0.5h2v7H5z"/></svg>';

/**
 * The states a page styles through a pointer or through focus, and the mark the player sets in place of each.
 * A frame can carry a mark in its own markup, to be drawn in that state from the start.
 */
export const STATE_MARKS = {
  hover: "data-mo-hover",
  active: "data-mo-active",
  focus: "data-mo-focus",
  "focus-visible": "data-mo-focus-visible",
  "focus-within": "data-mo-focus-within",
  visited: "data-mo-visited",
} as const;

/** How far the box of an outline stands from what it outlines, in pixels. */
export const OUTLINE_GAP = 3;

/** The mark on what a step acts on and the page asked to see outlined: what keys go to, what a click presses. */
export const OUTLINE_MARK = "data-mo-outline";

/** What can hold the focus, as a browser has it. */
export const FOCUSABLE =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"]';

/** What a press can make visited: a link that leads somewhere. */
export const VISITABLE = "a[href], area[href]";

/** What shows its focus even when the focus came from a press: the places a reader types into. */
export const TYPED_INTO =
  'textarea, [contenteditable=""], [contenteditable="true"], input:not([type="button"], [type="checkbox"], [type="radio"], [type="submit"], [type="reset"], [type="range"], [type="color"], [type="file"], [type="image"])';

/** How far into a step that waits for the reader the scene stops: the symbol has arrived and not yet pressed. */
export const PRACTICE_AT = 0.3;

/** The signs keyboards print on keys that have no letter, by the key's name in lower case. */
export const KEY_SIGNS: Readonly<Record<string, string>> = {
  enter: "⏎",
  return: "⏎",
  backspace: "⌫",
  delete: "⌦",
  escape: "⎋",
  esc: "⎋",
  tab: "⇥",
  space: "␣",
  shift: "⇧",
  control: "⌃",
  ctrl: "⌃",
  alt: "⌥",
  option: "⌥",
  meta: "⌘",
  cmd: "⌘",
  command: "⌘",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
};

/** How many of the last letters typed the bar of keys shows. */
export const KEYS_SHOWN = 18;

/** The sections of a figure a page can show or hide, and the parts of each it can choose among. */
export const SECTION_PARTS = {
  title: ["kind", "about", "menu"],
  caption: ["code", "frame", "interaction", "count", "words"],
  timeline: ["steps", "bar", "speed", "time"],
} as const;

/** How many pictures a second a recording takes. Enough to follow a gesture; few enough for a small file. */
export const GIF_FPS = 10;

/** A slide's padding, in hundredths of its height. */
export const SLIDE_PADDING = 6;

/** The height of a slide's title line, in hundredths of the slide's height. */
export const SLIDE_TITLE_LINE = 6;

/** The height of a slide's caption line, in hundredths of the slide's height. */
export const SLIDE_CAPTION_LINE = 4.5;

/** The space between the stage and a slide's title or caption, in hundredths of the slide's height. */
export const SLIDE_GAP = 3;

/** The part of a figure a bare slide shows: the screen, with the symbols over it. */
export const SLIDE_BARE = ".mo-stage";

/** How many pictures a second a video takes when none is asked for. */
export const VIDEO_FPS = 30;

/**
 * The H.264 profile and level a video is encoded with: High, at level 5.2, which takes pictures up to 4096 by
 * 2304 and a little beyond at the usual rates, and which presentation software and players decode.
 */
export const H264_CODEC = "avc1.640034";

/** How many bits a picture's pixel is given, on average: enough for the flat colours of an interface. */
export const VIDEO_BITS_PER_PIXEL = 0.08;

/** How often a video carries a picture a player can start from, in seconds. */
export const KEY_EVERY = 2;

/** The parts of a figure a recording leaves out: the controls, which nobody can press in a picture. */
export const RECORDING_OMITS = ".mo-opt, .mo-nav, .mo-tl, .mo-read, .mo-foot";

/** The speeds a scene can be played at when a page names none: half, as written, and double. */
export const SPEEDS = [0.5, 1, 2];

/** How much of a figure must be in view for it to play, as a fraction. */
export const IN_VIEW = 0.3;

/**
 * How near the viewport a figure must come for its frames to be drawn, as a margin round the viewport: one
 * viewport's height and width, so a figure is ready before a reader scrolls to it.
 */
export const NEAR = "100%";

/** The media query a reader's wish for reduced motion answers. */
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** How long to wait after the window stops changing size before fitting again, in milliseconds. */
export const REFIT_DELAY = 150;
