import type { ContextOptions, MotionProviderProps } from "../types.js";

/**
 * The arguments of `useProviderState`: every prop of `MotionProvider` is optional, so all of them come in one
 * options object. `children` is rendered by the provider, never handed to the hook.
 */
export type UseProviderStateProps = [
  options?: Omit<MotionProviderProps, "children">,
];

/** What `useProviderState` gives back: the value of the provider's context. */
export type UseProviderStateResult = ContextOptions;
