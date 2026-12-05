import type { MarkdownElementProps } from "@canonical/react-markdown";

/** The heading tags the editor's preview renders. */
export type PreviewHeadingTag = "h3" | "h4" | "h5" | "h6";

/** Props accepted by `PreviewHeading`. */
export type PreviewHeadingProps = MarkdownElementProps<"h3"> & {
  /** The heading tag to render. */
  readonly as: PreviewHeadingTag;
};
