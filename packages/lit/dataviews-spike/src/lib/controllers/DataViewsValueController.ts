import type { ReadonlyChannel } from "@canonical/dataviews-core";
import {
  isServer,
  type ReactiveController,
  type ReactiveControllerHost,
} from "lit";

/**
 * Reads one core channel for a host, and updates the host when what `select`
 * reads from it changes. The value is read through on every access; what the
 * host last drew is what the next change is compared with.
 */
export default class DataViewsValueController<T, TSelected = T>
  implements ReactiveController
{
  private readonly select: (value: T) => TSelected;
  private readonly isEqual: (previous: TSelected, next: TSelected) => boolean;
  private channel: ReadonlyChannel<T> | undefined;
  private release: (() => void) | undefined;
  private drawn: { readonly value: TSelected | undefined } | undefined;
  private connected = false;

  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly readChannel: () => ReadonlyChannel<T> | undefined,
    options: {
      readonly select?: (value: T) => TSelected;
      readonly isEqual?: (previous: TSelected, next: TSelected) => boolean;
    } = {},
  ) {
    this.select = options.select ?? ((value) => value as unknown as TSelected);
    this.isEqual = options.isEqual ?? Object.is;
    host.addController(this);
  }

  get value(): TSelected | undefined {
    const channel = this.readChannel();
    return channel === undefined ? undefined : this.select(channel.get());
  }

  /**
   * Reads nothing yet: a controller declared below this one may hold the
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

  /** The channel, or what `select` reads beside it, can be another one now. */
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
    const { drawn, value } = this;
    if (!this.connected || drawn === undefined) {
      return;
    }
    const isSame =
      drawn.value === undefined || value === undefined
        ? drawn.value === value
        : this.isEqual(drawn.value, value);
    if (!isSame) {
      this.host.requestUpdate();
    }
  }
}
