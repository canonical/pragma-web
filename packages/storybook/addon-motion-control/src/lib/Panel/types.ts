import type { ComponentProps } from "react";
import type { Command, Recording, SceneReport, SceneTick } from "../types.js";

interface OwnProps {
  /** The scenes of the story in view, as the preview last told of them. */
  reports: SceneReport[];
  /** Where each scene last was, by its id. */
  ticks: Record<string, SceneTick>;
  /** How far the last recording is, while one runs, or how it ended. */
  recording?: Recording;
  /** Whether the preview cannot reach the story's scenes, its `@canonical/react-motion-control` being too old. */
  unsupported?: boolean;
  /** Called with what the reader asks of a scene. */
  onCommand: (command: Command) => void;
}

/** Props for the panel: its own, and every attribute a native `<section>` accepts. */
export type PanelProps = OwnProps &
  Omit<ComponentProps<"section">, keyof OwnProps>;
