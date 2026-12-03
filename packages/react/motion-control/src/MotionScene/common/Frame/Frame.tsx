import { useContext } from "react";
import Context from "../../Context.js";
import type { FrameProps } from "./types.js";

const componentCssClassName = "mo-frame-live";

/**
 * One frame of a scene: the application's own components in one state, with a name the scene's steps call it
 * by. Every frame a scene shows is on the page at once, so each has its data and its size from the start; only
 * the frame in view shows and can be reached. A frame the scene never shows takes no room, so one set of
 * frames can serve many scenes.
 *
 * `import { MotionScene } from "@canonical/react-motion-control";`
 */
const Frame = ({ name, code, className, children, ...rest }: FrameProps) => {
  const scene = useContext(Context);
  const current = scene.current === name;
  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      data-frame={name}
      data-code={code}
      data-current={current ? "" : undefined}
      hidden={!scene.used.has(name)}
      inert={!current}
      {...rest}
    >
      {children}
    </div>
  );
};

export default Frame;
