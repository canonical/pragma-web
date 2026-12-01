import type { Shown } from "@canonical/motion-control/dom";
import { MotionScene } from "../MotionScene/index.js";
import type { MotionHintProps } from "./types.js";

const componentCssClassName = "mo-hint";

/** A hint shows the screen and the words of its caption, and nothing else. */
const SHOWN: Shown = {
  title: false,
  caption: { code: false, frame: false, interaction: false, count: false },
  timeline: false,
};

/**
 * A small scene that plays by itself beside the thing it explains: how a gesture works, what a control does.
 * It shows the screen and the words of its caption, with no title and no controls.
 *
 * `import { MotionHint } from "@canonical/react-motion-control";`
 */
const MotionHint = ({ className, ...rest }: MotionHintProps) => (
  <MotionScene
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    show={SHOWN}
    {...rest}
  />
);

MotionHint.Frame = MotionScene.Frame;

export default MotionHint;
