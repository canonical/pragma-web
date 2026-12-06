import type { ComponentProps } from "react";
import type { SceneReport } from "../types.js";

interface OwnProps {
  /** The scenes of the story in view, as the preview last told of them: each cast and its frames. */
  reports: Pick<SceneReport, "scene" | "frames">[];
}

/** Props for the lint panel: its own, and every attribute a native `<div>` accepts. */
export type LintPanelProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
