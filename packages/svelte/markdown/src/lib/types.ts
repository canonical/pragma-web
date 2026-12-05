import type { Component, Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The props an element override receives for the tag it replaces: the
 * element's attributes, spelled as HTML spells them (`class`, `data-…`,
 * `aria-…`), and its content as the `children` snippet.
 */
export type MarkdownElementProps<Tag extends keyof SvelteHTMLElements> =
  SvelteHTMLElements[Tag] & {
    /** What the element holds, drawn. Absent for an empty element. */
    readonly children?: Snippet;
  };

/** A capital letter: the first character of a tag's name. */
type CapitalLetter =
  | "A"
  | "B"
  | "C"
  | "D"
  | "E"
  | "F"
  | "G"
  | "H"
  | "I"
  | "J"
  | "K"
  | "L"
  | "M"
  | "N"
  | "O"
  | "P"
  | "Q"
  | "R"
  | "S"
  | "T"
  | "U"
  | "V"
  | "W"
  | "X"
  | "Y"
  | "Z";

/**
 * The props a tag's component receives: the tag's attributes as written in
 * the text, each a string (or `true` for a bare attribute), and its content
 * as the `children` snippet, absent when the tag holds nothing.
 */
export type MarkdownTagProps = {
  /** What the tag holds in the text, drawn. */
  readonly children?: Snippet;
  /** The tag's attributes: strings, or `true` for a bare attribute. */
  readonly [attribute: string]: unknown;
};

/**
 * A component a text may name as a tag. It is typed loosely so a component
 * with props of its own can be listed; it receives `MarkdownTagProps`.
 */
// biome-ignore lint/suspicious/noExplicitAny: any component may be listed; it receives MarkdownTagProps
export type MarkdownTagComponent = Component<any>;

/**
 * Which component renders each HTML element of a Markdown document, keyed by
 * tag name, and which tags a text may use.
 *
 * A lower-case key replaces an HTML element. Its value is either a component
 * that receives `MarkdownElementProps` for its tag, or another tag name to
 * render in its place (`{ h1: "h3" }` demotes top-level headings). A tag
 * with no entry renders as itself.
 *
 * A key that starts with a capital letter is a tag a text may use,
 * `<Callout title="Note">`, drawn by the component it names. With no such
 * key, a text is plain Markdown.
 */
export type MarkdownComponents = {
  readonly [Tag in keyof SvelteHTMLElements]?:
    | Component<MarkdownElementProps<Tag>>
    | keyof SvelteHTMLElements;
} & {
  readonly [Tag: `${CapitalLetter}${string}`]: MarkdownTagComponent | undefined;
};
