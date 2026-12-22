import type { ReadonlyChannel } from "@canonical/dataviews-core";
import {
  isServer,
  type ReactiveController,
  type ReactiveControllerHost,
} from "lit";

/**
 * Reads one core channel for a host, and updates the host when what `select`
 * reads from it changes. The value is read through on every access, never
 * copied at connection: the server renders without connecting a controller.
 */
export default class ChannelController<T, TSelected = T>
  implements ReactiveController
{
  private channel: ReadonlyChannel<T> | undefined;
  private release: (() => void) | undefined;
  private held: TSelected | undefined;

  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly readChannel: () => ReadonlyChannel<T> | undefined,
    private readonly select: (value: T) => TSelected = (value) =>
      value as unknown as TSelected,
    private readonly isEqual: (
      a: TSelected,
      b: TSelected,
    ) => boolean = Object.is,
  ) {
    host.addController(this);
  }

  get value(): TSelected | undefined {
    const channel = this.readChannel();
    return channel === undefined ? undefined : this.select(channel.get());
  }

  hostConnected(): void {
    this.follow();
  }

  /** The channel can be another one now: a new provider, new columns. */
  hostUpdate(): void {
    this.follow();
  }

  hostDisconnected(): void {
    this.release?.();
    this.release = undefined;
    this.channel = undefined;
  }

  private follow(): void {
    const next = this.readChannel();
    if (isServer || next === this.channel) {
      return;
    }
    this.release?.();
    this.channel = next;
    this.held = this.value;
    this.release = next?.subscribe(() => {
      const value = this.select(next.get());
      if (!this.isEqual(this.held as TSelected, value)) {
        this.held = value;
        this.host.requestUpdate();
      }
    });
  }
}
