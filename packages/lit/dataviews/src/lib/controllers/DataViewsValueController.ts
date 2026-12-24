import type { ReadonlyChannel } from "@canonical/dataviews-core";
import type { ReactiveController, ReactiveControllerHost } from "lit";

/**
 * Updates its host when what it selects from a channel changes. It subscribes
 * to the channel and starts nothing: a renderer outside every root calls
 * `provider.observe()` when it connects, and its answer when it leaves.
 *
 * Leave the type parameters to be inferred. A class cannot refuse a `TSelected`
 * written by hand without `select`: it compiles, and the value is then the
 * whole channel value, whatever the parameter says.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsValueController<TValue, TSelected = TValue>
  implements ReactiveController
{
  /**
   * @param host - The element updated.
   * @param readChannel - Reads the channel, on every update and never before
   * the first, so a replaced provider is followed and controllers may be
   * declared in any order.
   * @param options - `select` reads a part of the value, and again before each
   * update, so it may read the host's own properties; `isEqual` says whether
   * two of them say the same, `Object.is` by default.
   */
  constructor(
    host: ReactiveControllerHost,
    readChannel: () => ReadonlyChannel<TValue> | undefined,
    options?: {
      readonly select?: ((value: TValue) => TSelected) | undefined;
      readonly isEqual?:
        | ((previous: TSelected, next: TSelected) => boolean)
        | undefined;
    },
  );
  /** Undefined only while `readChannel` returns no channel. */
  get value(): TSelected | undefined;
  hostConnected(): void;
  hostUpdate(): void;
  hostDisconnected(): void;
}

export default DataViewsValueController;
