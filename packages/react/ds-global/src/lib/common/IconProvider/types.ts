import type { ReactNode } from "react";

/**
 * Props for the IconProvider component. The provider renders no element of its
 * own, so it extends no native props.
 */
export type IconProviderProps = {
  /** The content whose icons share their symbols. */
  children?: ReactNode;
};

/**
 * The icon instances inside one `IconProvider`, grouped by icon name: the
 * value of the provider's context. The first instance of a name, the leader,
 * stamps the `<symbol>`; the others reference it.
 *
 * An instance is claimed while it renders, so the server rendering and the
 * hydration that follows it agree on the leader, and registered once it
 * mounts. Mounted instances lead before claimed ones, so a render that never
 * mounted cannot keep the symbol.
 */
export type IconRegistry = {
  /** Records an instance of the named icon while it renders. */
  claim(icon: string, instance: string): void;
  /** Records a mounted instance of the named icon and notifies subscribers. */
  register(icon: string, instance: string): void;
  /** Removes an instance of the named icon and notifies subscribers. */
  unregister(icon: string, instance: string): void;
  /** Whether the instance is the leader of its icon. */
  isLeader(icon: string, instance: string): boolean;
  /** Calls the listener whenever an instance is registered or removed. */
  subscribe(listener: () => void): () => void;
};
