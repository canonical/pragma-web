import type { ComponentProps } from "react";

interface OwnProps {
  /** Where the scene last said it was, in milliseconds from its start. */
  time: number;
  /** How long the scene lasts, in milliseconds. */
  total: number;
  /** Whether the bar cannot be moved, as while the scene is recorded. */
  disabled?: boolean;
  /** Called with the time the reader moves the bar to. */
  onSeek: (time: number) => void;
}

/** Props for the scrubber: its own, and every attribute a native `<input>` accepts but its value and type. */
export type ScrubberProps = OwnProps &
  Omit<ComponentProps<"input">, keyof OwnProps | "type" | "value">;
