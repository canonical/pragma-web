import type { ComponentProps } from "react";
import type { MotionGlobals } from "../types.js";

interface OwnProps {
  /** The toolbar's global, as Storybook holds it. */
  globals: MotionGlobals;
  /** Whether the story sets the global itself, so the toolbar cannot change it. */
  locked: boolean;
  /** Called with the global as the reader changes it. */
  onChange: (globals: MotionGlobals) => void;
}

/** Props for the toolbar's controls: their own, and every attribute a native `<div>` accepts. */
export type ToolProps = OwnProps & Omit<ComponentProps<"div">, keyof OwnProps>;
