import type { Component, Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The attributes an HTML element of a document is drawn with, each by name:
 * every property `ELEMENT_PROPERTIES` in `@canonical/markdown-core/draw`
 * lists, spelled as HTML spells it. An attribute the element does not carry
 * is `undefined`.
 */
export type MarkdownElementAttributes = {
  readonly id?: string;
  readonly class?: string;
  readonly href?: string;
  readonly title?: string;
  readonly src?: string;
  readonly alt?: string;
  /** A table cell's alignment. */
  readonly align?: "left" | "center" | "right";
  readonly type?: string;
  readonly checked?: boolean;
  readonly disabled?: boolean;
  /** The number an ordered list starts at. */
  readonly start?: number;
  readonly "data-footnote-ref"?: string | boolean;
  readonly "data-footnote-backref"?: string | boolean;
  readonly "data-footnotes"?: string | boolean;
  readonly "data-admonition"?: string;
  readonly "aria-describedby"?: string;
  readonly "aria-label"?: string;
};

/**
 * The props an element override receives for the element it replaces: each
 * attribute Markdown produces, by name (`MarkdownElementAttributes`), and the
 * element's content as the `children` snippet. An override names the props it
 * uses and sets them on its element one by one.
 */
export type MarkdownElementProps = MarkdownElementAttributes & {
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
 * The props a tag's component receives: each of the tag's attributes as an
 * individual prop, named as written in the text, a string (or `true` for a
 * bare attribute), and its content as the `children` snippet, absent when the
 * tag holds nothing. A component names the props it uses.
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
 * that receives `MarkdownElementProps`, or another tag name to
 * render in its place (`{ h1: "h3" }` demotes top-level headings). A tag
 * with no entry renders as itself.
 *
 * A key that starts with a capital letter is a tag a text may use,
 * `<Callout title="Note">`, drawn by the component it names. With no such
 * key, a text is plain Markdown.
 */
export type MarkdownComponents = {
  readonly [Tag in keyof SvelteHTMLElements]?:
    | Component<MarkdownElementProps>
    | keyof SvelteHTMLElements;
} & {
  readonly [Tag: `${CapitalLetter}${string}`]: MarkdownTagComponent | undefined;
};
