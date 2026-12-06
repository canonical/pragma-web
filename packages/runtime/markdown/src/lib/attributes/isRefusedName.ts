import { EVENT_HANDLER, PROTOTYPE_NAMES, REFUSED_NAMES } from "./constants.js";

/**
 * Tell whether a property is never passed on, whatever its value: an event
 * handler (`on…`), `style`, or one React treats as an instruction
 * (`children`, `dangerouslySetInnerHTML`, `key`, `ref`,
 * `suppressHydrationWarning`, …), in any case (`REFUSED_NAMES`); or a
 * name every object inherits (`PROTOTYPE_NAMES`: `hasOwnProperty`,
 * `constructor`, `__proto__`, …), spelled exactly.
 */
export default function isRefusedName(name: string): boolean {
  return (
    EVENT_HANDLER.test(name) ||
    REFUSED_NAMES.has(name.toLowerCase()) ||
    PROTOTYPE_NAMES.has(name)
  );
}
