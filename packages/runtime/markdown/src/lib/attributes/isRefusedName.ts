import { EVENT_HANDLER, REFUSED_NAMES } from "./constants.js";

/**
 * Tell whether a property is never passed on, whatever its value and its
 * case: an event handler (`on…`), `style`, or one React treats as an
 * instruction (`children`, `dangerouslySetInnerHTML`, `key`, `ref`).
 */
export default function isRefusedName(name: string): boolean {
  return EVENT_HANDLER.test(name) || REFUSED_NAMES.has(name.toLowerCase());
}
