import type { ReactElement } from "react";
import Context from "./Context.js";
import { useProviderState } from "./hooks/index.js";
import type { MotionProviderProps } from "./types.js";

/**
 * Sets what every scene below it takes when its own props leave it out: whether to play as cuts for reduced
 * motion, whether to work only near the viewport, whether to start by itself, and what a figure shows beside
 * its screen; with `force`, those win over the scenes' own props. It
 * also tells `onMotion` of each scene below as it plays, and once it is gone, so a tool beside the page can
 * watch it and move it. Under another provider, what it leaves out is the outer one's, and the outer one is
 * told of its scenes too.
 *
 * `import { MotionProvider } from "@canonical/react-motion-control";`
 */
const Provider = ({
  children,
  ...options
}: MotionProviderProps): ReactElement => {
  const value = useProviderState(options);
  return <Context value={value}>{children}</Context>;
};

export default Provider;
