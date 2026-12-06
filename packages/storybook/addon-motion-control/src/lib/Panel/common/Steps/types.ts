import type { Timeline } from "@canonical/motion-control/timeline";
import type { ComponentProps } from "react";

interface OwnProps {
  /** The scene laid out in time. */
  timeline: Timeline;
  /** The index of the step in view. */
  current: number;
  /** The index of the step that waits for the reader, when one does. */
  awaiting?: number;
  /** Whether the steps cannot be picked, as while the scene is recorded. */
  disabled?: boolean;
  /** Called with the time a step starts at, when the reader picks the step. */
  onSeek: (time: number) => void;
}

/** Props for the step list of the panel: its own, and every attribute a native `<ol>` accepts. */
export type StepsProps = OwnProps & Omit<ComponentProps<"ol">, keyof OwnProps>;
