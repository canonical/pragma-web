import { useCallback, useContext, useMemo, useRef } from "react";
import Context from "../Context.js";
import type { ContextOptions } from "../types.js";
import type { UseProviderStateProps, UseProviderStateResult } from "./types.js";

/**
 * Works out what a `MotionProvider` hands to the scenes below it: its own settings over those of a provider
 * round it, the settings it forces under those an outer provider forces, and one way to tell it and every provider round it how a scene plays.
 *
 * That way stays the same for as long as the provider is in the page, whatever `onMotion` it is given on each
 * render, so a listener written inline, or one that sets state, does not make the scenes below draw again.
 *
 * @param options - The provider's props, but its children.
 * @returns The value of the provider's context.
 */
const useProviderState = (
  ...[options = {}]: UseProviderStateProps
): UseProviderStateResult => {
  const {
    reducedMotion,
    lazy,
    autoPlay,
    show,
    force = false,
    onMotion,
  } = options;
  const outer = useContext(Context);
  const listener = useRef(onMotion);
  listener.current = onMotion;
  const { dispatch: tellOuter } = outer;
  const dispatch = useCallback<ContextOptions["dispatch"]>(
    (id, scene, motion) => {
      listener.current?.(id, scene, motion);
      tellOuter(id, scene, motion);
    },
    [tellOuter],
  );
  return useMemo(
    () => ({
      reducedMotion: reducedMotion ?? outer.reducedMotion,
      lazy: lazy ?? outer.lazy,
      autoPlay: autoPlay ?? outer.autoPlay,
      show: show ?? outer.show,
      // A provider round this one that forces a setting wins: a tool round the page has the last word.
      forced: force
        ? {
            reducedMotion: outer.forced.reducedMotion ?? reducedMotion,
            lazy: outer.forced.lazy ?? lazy,
            autoPlay: outer.forced.autoPlay ?? autoPlay,
            show: outer.forced.show ?? show,
          }
        : outer.forced,
      dispatch,
    }),
    [reducedMotion, lazy, autoPlay, show, force, outer, dispatch],
  );
};

export default useProviderState;
