import type { ReactNode } from "react";

/** The heading tags the editor's preview renders. */
export type PreviewHeadingTag = "h3" | "h4" | "h5" | "h6";

/** Props accepted by `PreviewHeading`. */
export type PreviewHeadingProps = {
  /** The heading tag to render. */
  readonly as: PreviewHeadingTag;
  /** The heading's content. */
  readonly children?: ReactNode;
};
