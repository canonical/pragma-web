import type { MarkdownLimits } from "../limits/types.js";
import type { TagKinds, TagList } from "../tags/types.js";
import type { MarkdownRoot } from "../tree/types.js";

/**
 * A Markdown document read into its HTML syntax tree (hast): plain data that
 * survives `JSON.stringify` and `JSON.parse` unchanged, so it can be computed
 * once, stored or sent over the network, and drawn later by a drawer such as
 * `MarkdownTree` in `@canonical/markdown-react`.
 */
export type MarkdownTreeData = MarkdownRoot;

/** A problem found while reading a document, at a position in its source. */
export type MarkdownError = {
  /** The line of the source the problem is on, from 1. */
  readonly line: number;
  /** The column of the source the problem starts at, from 1. */
  readonly column: number;
  /** What is wrong, in a sentence meant for the document's author. */
  readonly message: string;
};

/** Options accepted by `readMarkdown`. */
export type ReadMarkdownOptions = {
  /**
   * Whether to sanitise the tree against the allow-list of what Markdown
   * produces. Defaults to `true`. Raw HTML in the source never becomes
   * elements either way: sanitised, it is removed; unsanitised, it is kept as
   * literal text. Every other part of the tree is the same either way.
   */
  readonly sanitize?: boolean;
  /**
   * The tags the text may use, such as `["Callout", "Icon"]`, or a drawer's
   * components map, whose keys with a component are the tags: names that
   * start with a capital letter. Other names, and entries with no
   * component, are ignored. With none, the text is plain Markdown, and `<`
   * before a letter is raw HTML. Defaults to none.
   */
  readonly tags?: TagList;
  /**
   * Limits to apply in place of the defaults (`DEFAULT_LIMITS`): any of
   * `MarkdownLimits`, such as `{ maxLength: 1_000_000 }`. A text past one is
   * refused; see `readMarkdown`.
   */
  readonly limits?: Partial<MarkdownLimits>;
  /**
   * What every id the tree holds starts with, and every reference to one:
   * `"intro-"` gives `intro-user-content-hello` for `# Hello`, footnotes
   * `intro-user-content-fn-1`, and the footnotes heading
   * `intro-footnote-label`. Give each text drawn on one page its own, so
   * their ids never collide; a drawer's guard takes the same prefix.
   * Defaults to none: `user-content-hello` and `footnote-label`.
   */
  readonly idPrefix?: string;
  /**
   * Extra schemes a Markdown link may use, besides the safe ones, such as
   * `["ds"]` for `[Button](ds:Button)`: compared in any case, kept on the
   * link's `href` exactly as written, so an `a` override can draw it as it
   * likes. Only links (`[text](ds:x)`, reference links and `<ds:x>`) take
   * them; images, tags and literal autolinks do not. A name that is not a
   * scheme's, or `javascript`, `vbscript`, `data`, `blob` or `file`, throws.
   * Defaults to none.
   */
  readonly linkSchemes?: readonly string[];
  /**
   * What each tag's component draws (`TagKinds`): `block`, `inline` or
   * `interactive`. A tag of a declared kind may sit only where the HTML
   * element of its kind may: one out of place (an interactive tag inside a
   * link, a block tag in a line of text) is an error, and the text is read
   * as plain Markdown. A kind that does not exist throws a `TypeError`.
   * Pass the same kinds to the drawer. Defaults to none.
   */
  readonly tagKinds?: TagKinds;
};

/** What `readMarkdown` returns. */
export type ReadMarkdownResult = {
  /** The text's HTML syntax tree, ready to draw. */
  readonly tree: MarkdownTreeData;
  /**
   * The problems found: in the text's tags, or a limit the text goes past.
   * A text with problems in its tags still has a tree, the text read as
   * plain Markdown; a text past a limit has the text as written, in one
   * paragraph.
   */
  readonly errors: readonly MarkdownError[];
};
