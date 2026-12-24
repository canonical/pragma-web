import type { ReadonlyChannel } from "@canonical/dataviews-core";
import {
  isServer,
  type ReactiveController,
  type ReactiveControllerHost,
} from "lit";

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
export default class DataViewsValueController<TValue, TSelected = TValue>
  implements ReactiveController
{
  private readonly host: ReactiveControllerHost;
  private readonly readChannel: () => ReadonlyChannel<TValue> | undefined;
  private readonly select: (value: TValue) => TSelected;
  private readonly isEqual: (previous: TSelected, next: TSelected) => boolean;
  private channel: ReadonlyChannel<TValue> | undefined;
  private release: (() => void) | undefined;
  /** What the host last drew: what the next change is compared with. */
  private drawn: { readonly value: TSelected | undefined } | undefined;
  private connected = false;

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
    options: {
      readonly select?: ((value: TValue) => TSelected) | undefined;
      readonly isEqual?:
        | ((previous: TSelected, next: TSelected) => boolean)
        | undefined;
    } = {},
  ) {
    this.host = host;
    this.readChannel = readChannel;
    // Without `select` the value is the channel's own: the two parameters
    // are then one type, which no signature of a class can say.
    this.select =
      options.select ?? ((value: TValue) => value as unknown as TSelected);
    this.isEqual = options.isEqual ?? Object.is;
    host.addController(this);
  }

  /** Undefined only while `readChannel` returns no channel. */
  get value(): TSelected | undefined {
    const channel = this.readChannel();
    return channel === undefined ? undefined : this.select(channel.get());
  }

  /**
   * Reads nothing yet: a controller declared after this one may hold the
   * channel, and connects after it. A host put back in the page is compared
   * a microtask later, once every controller has connected.
   */
  hostConnected(): void {
    this.connected = true;
    if (this.drawn !== undefined) {
      queueMicrotask(() => {
        this.follow();
        this.compare();
      });
    }
  }

  /** The channel, or what `select` reads beside it, may be another by now. */
  hostUpdate(): void {
    this.follow();
    this.drawn = { value: this.value };
  }

  hostDisconnected(): void {
    this.connected = false;
    this.release?.();
    this.release = undefined;
    this.channel = undefined;
  }

  private follow(): void {
    const next = this.readChannel();
    if (isServer || !this.connected || next === this.channel) {
      return;
    }
    this.release?.();
    this.channel = next;
    this.release = next?.subscribe(() => this.compare());
  }

  private compare(): void {
    const { drawn } = this;
    if (!this.connected || drawn === undefined) {
      return;
    }
    const { value } = this;
    const isSame =
      drawn.value === undefined || value === undefined
        ? drawn.value === value
        : this.isEqual(drawn.value, value);
    if (!isSame) {
      this.host.requestUpdate();
    }
  }
}
