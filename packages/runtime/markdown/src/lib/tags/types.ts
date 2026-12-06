/**
 * The tags a text may use, or a drawer draws besides the HTML elements: a
 * list of names, or a components map keyed by name, in which an entry with
 * no component (`undefined` or `null`) names no tag.
 */
export type TagList = Iterable<string> | { readonly [name: string]: unknown };

/**
 * What a tag's component draws, declared so the guard can place it as it
 * places an HTML element: `block`, flow content such as a callout (placed
 * and filled as a quote is); `inline`, phrasing content such as an icon
 * (placed and filled as emphasis is); `interactive`, a link or a control
 * (placed and filled as a link is, so it never sits below a link or
 * another interactive tag). A tag with no kind sits wherever text may, and
 * what it draws is its component's responsibility.
 */
export type TagKind = "block" | "inline" | "interactive";

/** The kind of each tag a caller declares, by tag name. */
export type TagKinds = { readonly [tag: string]: TagKind | undefined };
