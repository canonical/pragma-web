import type { Options as ToHastOptions } from "mdast-util-to-hast";

/**
 * Raw HTML is carried into the HTML syntax tree as `raw` nodes, so the
 * sanitiser can remove it, or, unsanitised, so it can be shown as literal
 * text. It is never parsed into elements.
 */
export const TO_HAST_OPTIONS: ToHastOptions = { allowDangerousHtml: true };
