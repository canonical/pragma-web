import { defaultSchema, type Schema } from "hast-util-sanitize";
import { ADMONITION_KINDS } from "../admonitions/constants.js";

/**
 * The sanitising schema: hast-util-sanitize's default, GitHub-like schema, which
 * also lets a `<blockquote>` keep a `data-admonition` attribute naming one of
 * the five admonition kinds. Any other value of that attribute is removed.
 *
 * Unlike the default schema, it prefixes no `id` or `aria-*` reference with
 * `user-content-`. The only ids in a sanitised tree are the ones Markdown
 * generates, because raw HTML is removed: GFM footnote ids, which already
 * carry `user-content-`, and the fixed id of the footnotes label. Prefixing
 * them a second time would leave every footnote link pointing at an id that
 * no longer exists, since links are not rewritten.
 */
export const SANITIZE_SCHEMA: Schema = {
  ...defaultSchema,
  clobber: [],
  attributes: {
    ...defaultSchema.attributes,
    blockquote: [
      /* v8 ignore start -- hast-util-sanitize's default schema always lists
         blockquote attributes; the fallback guards its optional type */
      ...(defaultSchema.attributes?.blockquote ?? []),
      /* v8 ignore stop */
      ["dataAdmonition", ...ADMONITION_KINDS],
    ],
  },
};
