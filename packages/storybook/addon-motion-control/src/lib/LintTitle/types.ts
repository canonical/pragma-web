import type { ComponentProps } from "react";
import type { LintedScene } from "../types.js";

interface OwnProps {
  /** The scenes of the story in view: each cast and its frames. */
  reports: LintedScene[];
}

/** Props for the lint panel's title: its own, and every attribute a native `<span>` accepts. */
export type LintTitleProps = OwnProps &
  Omit<ComponentProps<"span">, keyof OwnProps>;
