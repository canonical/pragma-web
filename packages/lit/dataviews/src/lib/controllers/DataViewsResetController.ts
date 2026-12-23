import type { DataViewsStore, ResetConfig } from "@canonical/dataviews-core";
import type { ReactiveController, ReactiveControllerHost } from "lit";

/**
 * Whether a reset would change anything, where it leads, and the reset. The
 * control over it is the application's: a link with `href`, else a button.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsResetController implements ReactiveController {
  /**
   * @param host - The element updated.
   * @param readStore - Reads the store, on every update: the scope's own, never
   * a copy, whose address could not be followed.
   * @param readConfig - Reads what to reset, and where to land, on every
   * update; everything, to where the provider started, when left out or
   * undefined.
   */
  constructor(
    host: ReactiveControllerHost,
    readStore: () => DataViewsStore<object> | undefined,
    readConfig?: () => ResetConfig | undefined,
  );
  /** False while `readStore` returns no store. */
  get resettable(): boolean;
  /** Where the reset lands as a link; null where addresses cannot be spelled. */
  get href(): string | null;
  /** Resets, and says whether anything changed. */
  readonly reset: () => boolean;
  hostConnected(): void;
  hostUpdate(): void;
  hostDisconnected(): void;
}

export default DataViewsResetController;
