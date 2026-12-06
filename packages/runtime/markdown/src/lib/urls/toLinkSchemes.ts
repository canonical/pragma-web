import { DANGEROUS_SCHEME, LINK_SCHEME } from "./constants.js";

/**
 * Check the extra schemes a caller lets a Markdown link use, and return
 * them in lower case. A name that is not a scheme's (`^[a-z][a-z0-9+.-]*$`),
 * or a scheme that can run code or load a document of the author's
 * choosing (`javascript`, `vbscript`, `data`, `blob`, `file`), throws a
 * `TypeError`: listing one is a mistake, never ignored.
 */
export default function toLinkSchemes(
  schemes: readonly string[] = [],
): ReadonlySet<string> {
  const checked = new Set<string>();
  for (const scheme of schemes) {
    const name = scheme.toLowerCase();
    if (!LINK_SCHEME.test(name)) {
      throw new TypeError(`\`${scheme}\` is not the name of a scheme`);
    }
    if (DANGEROUS_SCHEME.test(`${name}:`)) {
      throw new TypeError(
        `\`${name}:\` can run code or load a document, so no link may use it`,
      );
    }
    checked.add(name);
  }
  return checked;
}
