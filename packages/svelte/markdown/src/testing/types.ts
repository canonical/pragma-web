/** The tag sets a hydration fixture can draw a text with. */
export type FixtureTags = "none" | "corpus" | "spreading" | "counter";

/** Props of the hydration fixture: plain data, so a server can render it. */
export type HydrationFixtureProps = {
  /** The text to draw. */
  readonly source: string;
  /** Which components the map holds besides `defaultComponents`. */
  readonly tags: FixtureTags;
  /** Whether to read the text ahead of time and draw the stored tree. */
  readonly stored?: boolean;
  /** Whether to sanitise. */
  readonly sanitize?: boolean;
};
