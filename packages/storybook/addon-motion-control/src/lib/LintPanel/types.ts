import type { ComponentProps } from "react";
import type { LintedScene } from "../types.js";

interface OwnProps {
  /** The scenes of the story in view, as the preview last told of them: each cast and its frames. */
  reports: LintedScene[];
}

/** Props for the lint panel: its own, and every attribute a native `<div>` accepts. */
export type LintPanelProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
