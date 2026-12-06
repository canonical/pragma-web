import { useContext, useMemo } from "react";
import Context from "./Context.js";
import type { MotionProviderProps } from "./types.js";

/**
 * Sets what every scene below it takes when its own props leave it out: whether to play as cuts for reduced
 * motion and whether to work only near the viewport. It also hands each scene, as it plays, to `onMotion`, so
 * a tool beside the page can watch it and move it. Under another provider, what it leaves out is the outer
 * one's.
 *
 * `import { MotionProvider } from "@canonical/react-motion-control";`
 */
const Provider = ({
  reducedMotion,
  lazy,
  onMotion,
  children,
}: MotionProviderProps) => {
  const outer = useContext(Context);
  const defaults = useMemo(
    () => ({
      reducedMotion: reducedMotion ?? outer.reducedMotion,
      lazy: lazy ?? outer.lazy,
      onMotion: onMotion ?? outer.onMotion,
    }),
    [reducedMotion, lazy, onMotion, outer],
  );
  return <Context value={defaults}>{children}</Context>;
};

export default Provider;
