import type { Position, Timeline } from "@canonical/motion-control/timeline";
import type { ComponentProps } from "react";

interface OwnProps {
  /** The scene laid out in time. */
  timeline: Timeline;
  /** The step in view, and how far into it. */
  position: Position;
  /** Called with the time a step starts at, when the reader picks the step. */
  onSeek: (time: number) => void;
}

/** Props for the step list of the panel: its own, and every attribute a native `<ol>` accepts. */
export type StepsProps = OwnProps & Omit<ComponentProps<"ol">, keyof OwnProps>;
