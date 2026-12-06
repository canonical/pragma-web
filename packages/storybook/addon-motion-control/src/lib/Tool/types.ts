import type { ComponentProps } from "react";
import type { MotionGlobals } from "../types.js";

interface OwnProps {
  /** The toolbar's globals, as Storybook holds them. */
  globals: MotionGlobals;
  /** Why each global cannot be changed now, by its key, when it cannot. Nothing is locked when left out. */
  locked?: Partial<Record<keyof MotionGlobals, string>>;
  /** Called with the global the reader changes and its new setting. */
  onChange: (globals: MotionGlobals) => void;
}

/** Props for the toolbar's controls: their own, and every attribute a native `<div>` accepts. */
export type ToolProps = OwnProps & Omit<ComponentProps<"div">, keyof OwnProps>;
