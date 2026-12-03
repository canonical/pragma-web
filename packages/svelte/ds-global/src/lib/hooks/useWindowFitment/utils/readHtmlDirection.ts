/**
 * Read the document's writing direction from the root `<html>` element — the
 * single source of truth for the app's locale direction. Since the popup is
 * portalled under `<html>` too, both the positioning and any CSS keyed on
 * `html[dir="rtl"]` (e.g. a mirrored caret) agree without per-element reads.
 * @note Impure — reads the DOM. Defaults `ltr` on the server.
 */
export default function readHtmlDirection(): "ltr" | "rtl" {
  if (typeof document === "undefined") return "ltr";
  return document.documentElement.dir === "rtl" ? "rtl" : "ltr";
}
