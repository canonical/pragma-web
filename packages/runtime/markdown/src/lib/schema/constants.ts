import { defaultSchema, type Schema } from "hast-util-sanitize";
import { ELEMENT_PROPERTIES } from "../elements/constants.js";
import { SAFE_URL_PROTOCOLS } from "../urls/constants.js";
import toSchemaAttributes from "./toSchemaAttributes.js";

/**
 * The sanitising schema: hast-util-sanitize's default, GitHub-like schema,
 * with its attributes replaced by `ELEMENT_PROPERTIES`, the properties the
 * reader produces with the values it gives them, and every URL property
 * checked against `SAFE_URL_PROTOCOLS`.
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
  attributes: toSchemaAttributes(ELEMENT_PROPERTIES),
  protocols: {
    cite: [...SAFE_URL_PROTOCOLS],
    href: [...SAFE_URL_PROTOCOLS],
    longDesc: [...SAFE_URL_PROTOCOLS],
    src: [...SAFE_URL_PROTOCOLS],
  },
};
