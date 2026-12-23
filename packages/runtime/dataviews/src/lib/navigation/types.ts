/**
 * The navigation port: where the query is projected and read back, the
 * configuration of each adapter the core ships, and the platform surface
 * the window one composes. Reads and navigations preserve repeated
 * parameters (`status=failed&status=cancelled`), and there is no scalar
 * flattening anywhere in the port.
 */

/**
 * How a navigation enters history: `push` appends an entry Back returns
 * from, `replace` respells the current one.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type HistoryMode = "push" | "replace";

/**
 * How one navigation enters the adapter's history.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type NavigateOptions = { readonly history: HistoryMode };

/**
 * The navigation port: where the provider projects the query and reads it back.
 * Its subscribers hear each navigation at most once, in order, landed as it was
 * spelled.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type NavigationAdapter = {
  /** The current parameters, repeated ones intact, as a fresh object. */
  readonly read: () => URLSearchParams;
  /** Put these parameters in place, entering history as asked. */
  readonly navigate: (
    params: URLSearchParams,
    options: NavigateOptions,
  ) => void;
  /** Hear every change, Back and Forward included; returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
  /**
   * Spell parameters as a URL; its presence turns on every no-JS link and form.
   */
  readonly spellHref?: (params: URLSearchParams) => string;
};

/**
 * Configuration of one memory adapter.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MemoryNavigationConfig = {
  /** The parameters it starts on; none when left out. */
  readonly params?: string | undefined;
};

/**
 * The memory adapter: a history stack of its own, and no href.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type MemoryNavigation = Omit<NavigationAdapter, "spellHref"> & {
  /** Step back through the stack; false at its start. */
  readonly back: () => boolean;
  /** Step forward; false at its end. */
  readonly forward: () => boolean;
};

/**
 * Configuration of one window adapter.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type WindowNavigationConfig = {
  /**
   * The platform it reads and navigates; the browser's frame when left out.
   * A router over the browser's Navigation API must keep its view
   * transitions: with `viewTransition: false` it mounts a page before the
   * address moved, and a table mounted by Back then cancels it.
   */
  readonly platform?: PlatformLocation | undefined;
};

/**
 * Configuration of one request adapter.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type RequestNavigationConfig = {
  /** The request's URL: absolute, or a path with its query. */
  readonly url: string | URL;
};

/**
 * The minimal platform surface the window adapter composes, satisfied
 * structurally by @canonical/router-core's `PlatformAdapter` without a
 * dependency edge. Only the read, navigate and subscribe members: platform
 * navigation state payloads are not part of the port.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type PlatformLocation = {
  readonly getLocation: () => string | URL;
  readonly navigate: (
    url: string,
    options?: { readonly replace?: boolean },
  ) => void;
  /** Its listener is handed the address moved to, as `getLocation` spells it. */
  readonly subscribe: (
    listener: (location: string | URL) => void,
  ) => () => void;
};
