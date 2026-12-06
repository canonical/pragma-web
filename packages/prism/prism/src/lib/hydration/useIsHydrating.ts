import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

/**
 * True on the server and while the browser hydrates, false after: the server
 * snapshot is read in both, so a component draws the same markup in each.
 */
export default function useIsHydrating(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => false,
    () => true,
  );
}
