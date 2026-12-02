import {
  useContext,
  useId,
  useLayoutEffect,
  useSyncExternalStore,
} from "react";
import Context from "../Context.js";
import type { UseIconSymbolProps, UseIconSymbolResult } from "./types.js";

/** The subscription of an icon outside a provider, which never changes. */
const subscribeNowhere = () => () => {};

/**
 * Returns the symbol an icon instance draws. Inside an `IconProvider`, every
 * instance of an icon shares one symbol, `ds-icon-<name>`, stamped by its
 * leader, the first instance. Outside one, each instance stamps its own,
 * named after its `useId`.
 * @note Impure: claims the instance in the provider's registry while
 * rendering, so the server rendering and the hydration agree on the leader.
 */
const useIconSymbol = (...[icon]: UseIconSymbolProps): UseIconSymbolResult => {
  const registry = useContext(Context);
  const instance = useId();
  registry?.claim(icon, instance);

  const getLeadership = () => !registry || registry.isLeader(icon, instance);
  const isLeader = useSyncExternalStore(
    registry?.subscribe ?? subscribeNowhere,
    getLeadership,
    getLeadership,
  );

  // Keeps this instance registered under its current icon name, moving it
  // when the name changes and removing it when the icon unmounts, so the
  // next instance of the icon takes over the symbol. A layout effect, so the
  // hand-over is drawn in the same frame as the unmount.
  useLayoutEffect(() => {
    if (!registry) return;
    registry.register(icon, instance);
    return () => registry.unregister(icon, instance);
  }, [registry, icon, instance]);

  return {
    symbolId: registry ? `ds-icon-${icon}` : `${instance}-${icon}`,
    isLeader,
  };
};

export default useIconSymbol;
