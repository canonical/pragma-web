import type { ComponentProps } from "react";
import type { ReducedMotionSetting } from "../types.js";

interface OwnProps {
  /** The toolbar's reduced motion, as the addon's global holds it. `"user"` when left out. */
  reducedMotion?: ReducedMotionSetting;
  /** Why the setting cannot be changed now, when it cannot. It can when left out. */
  locked?: string;
  /** Called with the setting the reader picks. */
  onChange: (reducedMotion: ReducedMotionSetting) => void;
}

/** Props for the toolbar's control: its own, and every attribute a native `<div>` accepts. */
export type ToolProps = OwnProps & Omit<ComponentProps<"div">, keyof OwnProps>;
