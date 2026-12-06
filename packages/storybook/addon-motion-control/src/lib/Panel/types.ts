import type { ComponentProps } from "react";
import type { Command, Recording, SceneReport } from "../types.js";

interface OwnProps {
  /** The scenes of the story in view, as the preview last told of them. */
  reports: SceneReport[];
  /** How far the last recording is, while one runs or once one failed. */
  recording?: Recording;
  /** Called with what the reader asks of a scene. */
  onCommand: (command: Command) => void;
}

/** Props for the panel: its own, and every attribute a native `<div>` accepts. */
export type PanelProps = OwnProps & Omit<ComponentProps<"div">, keyof OwnProps>;
