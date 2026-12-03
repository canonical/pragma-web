import type { ComponentProps } from "react";

interface OwnProps {
  /** The frame's name, as the scene's steps call it: `<view>.<state>`. */
  name: string;
  /** The short code the panel shows for the frame. */
  code?: string;
}

/** Props for `MotionScene.Frame`: its own, and every attribute a native `<div>` accepts. */
export type FrameProps = OwnProps & Omit<ComponentProps<"div">, keyof OwnProps>;
