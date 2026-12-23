/**
 * How long a press that ended waits for its click, which a touch brings some
 * tasks after `pointerup`. The click or the next key ends the wait.
 */
export const PRESS_LANDING_MS = 100;

/** What can take focus, whether or not Tab reaches it. */
export const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";

/** What Tab reaches without a script's help, but no negative tab index. */
export const TABBABLE: string = [
  "a[href]",
  "area[href]",
  "button:not(:disabled)",
  'input:not(:disabled):not([type="hidden"])',
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "details > summary:first-of-type",
  "iframe",
  "embed",
  "object",
  "audio[controls]",
  "video[controls]",
  '[contenteditable]:not([contenteditable="false"])',
  "[tabindex]:not(:disabled)",
]
  .map((selector) => `${selector}:not([tabindex^="-"])`)
  .join(", ");

/** The attributes that decide what Tab reaches, watched for each change. */
export const TABBABLE_ATTRIBUTES: readonly string[] = [
  "href",
  "disabled",
  "tabindex",
  "type",
  "contenteditable",
  "controls",
  "hidden",
  "inert",
  "open",
];
