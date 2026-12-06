import { ID_PREFIX } from "./constants.js";

/**
 * Check an id prefix: none, or a name ending with `-` (`^[A-Za-z][\w-]*-$`). Every id it
 * starts holds a hyphen after it (`user-content-`, `footnote-label`), so
 * no prefix can make an id that shadows a page global. A prefix with a
 * space, a quote or another character would split an `aria-describedby`
 * into references to the page's own elements, so it throws a `TypeError`.
 */
export default function toIdPrefix(prefix = ""): string {
  if (prefix !== "" && !ID_PREFIX.test(prefix)) {
    throw new TypeError(
      `\`${prefix}\` is not an id prefix: it must start with a letter, hold only letters, digits, \`_\` and \`-\`, and end with \`-\``,
    );
  }
  return prefix;
}
