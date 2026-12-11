import type { ComponentProps, JSX, ReactNode } from "react";

/**
 * The props an element override receives for the tag it replaces: the tag's
 * own native props, plus `node`.
 *
 * `Markdown` passes `node`, the HTML syntax-tree element being rendered;
 * compiled MDX passes nothing in its place. An override takes the props it
 * uses by name and passes each one on by name, as the default elements do:
 * `({ href, children }) => <Link href={href}>{children}</Link>`.
 */
export type MarkdownElementProps<Tag extends keyof JSX.IntrinsicElements> =
  ComponentProps<Tag> & {
    /** The HTML syntax-tree element being rendered, when the renderer has one. */
    readonly node?: unknown;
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
 * the text, each a string (or `true` for a bare attribute), its content as
 * `children`, and `node`, as an element override receives it.
 */
export type MarkdownTagProps = {
  /** What the tag holds in the text, drawn. */
  readonly children?: ReactNode;
  /** The HTML syntax-tree element being rendered, when the renderer has one. */
  readonly node?: unknown;
  /** The tag's attributes: strings, or `true` for a bare attribute. */
  readonly [attribute: string]: unknown;
};

/**
 * A component a text may name as a tag. It is typed loosely so a component
 * with props of its own can be listed; it receives `MarkdownTagProps`.
 */
export type MarkdownTagComponent = (props: never) => ReactNode;

/**
 * Which component renders each HTML element of a Markdown or MDX document,
 * keyed by tag name, and which tags a text may use.
 *
 * A lower-case key replaces an HTML element. Its value is either a function
 * component that receives `MarkdownElementProps` for its tag, or another tag
 * name to render in its place (`{ h1: "h3" }` demotes top-level headings). A
 * tag with no entry renders as itself.
 *
 * A key that starts with a capital letter is a tag a text may use,
 * `<Callout title="Note">`, drawn by the component it names. An entry whose
 * value is `undefined` names no tag. With no such key, a text is plain
 * Markdown.
 */
export type MarkdownComponents = {
  readonly [Tag in keyof JSX.IntrinsicElements]?:
    | ((props: MarkdownElementProps<Tag>) => ReactNode)
    | keyof JSX.IntrinsicElements;
} & {
  readonly [Tag: `${CapitalLetter}${string}`]: MarkdownTagComponent | undefined;
};
