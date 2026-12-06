/** The tag sets a hydration fixture can draw a text with. */
export type FixtureTags =
  | "none"
  | "corpus"
  | "spreading"
  | "counter"
  | "fuzz"
  | "fuzz-spreading";

/** Props of the hydration fixture: plain data, so a server can render it. */
export type HydrationFixtureProps = {
  /** The text to draw, read by `Markdown`. */
  readonly source?: string;
  /** A stored tree to draw with `MarkdownTree`, in place of a text. */
  readonly tree?: unknown;
  /** Which components the map holds besides `defaultComponents`. */
  readonly tags: FixtureTags;
  /** Whether to read the text ahead of time and draw the stored tree. */
  readonly stored?: boolean;
  /** What each tag's component draws, passed to the reader and the guard. */
  readonly tagKinds?: Readonly<
    Record<string, "block" | "inline" | "interactive" | undefined>
  >;
  /** Whether to give the drawer an `idPrefix` built from `$props.id()`. */
  readonly generatedIdPrefix?: boolean;
  /** Whether raw HTML in the text is removed rather than shown as text. */
  readonly sanitize?: boolean;
};
