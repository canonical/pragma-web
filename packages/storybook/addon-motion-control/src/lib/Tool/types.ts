import type { ComponentProps } from "react";
import type { Setting } from "../types.js";

interface OwnProps {
  /** Whether the story's scenes play as cuts, for reduced motion. */
  reducedMotion: Setting;
  /** Whether the story's scenes work only near the viewport. */
  lazy: Setting;
  /** Called with the global to change and its new setting. */
  onChange: (key: string, setting: Setting) => void;
}

/** Props for the toolbar's controls: their own, and every attribute a native `<div>` accepts. */
export type ToolProps = OwnProps & Omit<ComponentProps<"div">, keyof OwnProps>;
