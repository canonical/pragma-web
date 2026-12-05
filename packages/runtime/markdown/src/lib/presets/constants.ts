/**
 * The unified plugin lists every renderer in this package runs. They live together because `Markdown`, the
 * MDX preset and `extractHeadings` must agree on all of them: a heading id
 * computed by one is only useful if every other one computes the same.
 */
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import type { Pluggable } from "unified";
import { remarkAdmonitions } from "../admonitions/index.js";
import { SANITIZE_SCHEMA } from "../schema/index.js";
import remarkGfmSyntax from "./remarkGfmSyntax.js";

/**
 * The prefix every heading id carries: `# Hello world` gets the id
 * `user-content-hello-world`.
 *
 * Markdown is often written by someone other than the page's author, so its
 * ids share a namespace with nothing on the page. `user-content-` is the
 * prefix GitHub uses for rendered content and the one GFM footnote ids carry.
 * A hyphenated id is never exposed as a bare global variable, so a heading
 * cannot clobber a global the page's scripts rely on. Slugging runs after
 * sanitising with this fixed prefix, so a heading has the same id whether the
 * document was sanitised or not, and whether it was rendered from Markdown or
 * compiled from MDX.
 */
export const HEADING_ID_PREFIX = "user-content-";

/**
 * The remark (Markdown syntax tree) plugins: GitHub-flavoured Markdown
 * (tables, task lists, strikethrough, autolinks, footnotes) and GitHub-style
 * admonitions (`> [!NOTE]`). They read Markdown; they do not teach a
 * Markdown serialiser to write GitHub-flavoured Markdown back out.
 */
export const remarkPreset: readonly Pluggable[] = [
  remarkGfmSyntax,
  remarkAdmonitions,
];

/**
 * The rehype (HTML syntax tree) plugins: an `id` on every heading, slugged
 * from its text and prefixed with `HEADING_ID_PREFIX`. Duplicate headings get
 * `-1`, `-2`, … suffixes in document order.
 */
export const rehypePreset: readonly Pluggable[] = [
  [rehypeSlug, { prefix: HEADING_ID_PREFIX }],
];

/**
 * `rehypePreset` preceded by the sanitiser. Slugging comes second so the ids
 * it gives headings are never subject to the sanitiser.
 */
export const sanitizedRehypePreset: readonly Pluggable[] = [
  [rehypeSanitize, SANITIZE_SCHEMA],
  ...rehypePreset,
];

export { SANITIZE_SCHEMA };
