import type { ReadonlyChannel } from "@canonical/dataviews-core";
import { isServer, nothing } from "lit";
import { AsyncDirective, directive } from "lit/async-directive.js";

type Select = (value: never) => unknown;

/**
 * Binds one template part to one channel: a publication writes that part and
 * runs no host update and no other template.
 */
class ObserveDirective extends AsyncDirective {
  private channel: ReadonlyChannel<unknown> | undefined;
  private select: Select | undefined;
  private release: (() => void) | undefined;
  private held: unknown;

  render(channel: ReadonlyChannel<unknown>, select?: Select): unknown {
    this.select = select;
    const value = this.read(channel);
    if (isServer) {
      // Subscribes to nothing, and spells false as `flag` does.
      return value === false ? nothing : value;
    }
    this.follow(channel);
    this.held = value;
    return value;
  }

  protected override disconnected(): void {
    this.release?.();
    this.release = undefined;
  }

  protected override reconnected(): void {
    const { channel } = this;
    if (channel === undefined) {
      return;
    }
    this.channel = undefined;
    this.follow(channel);
    this.publish(channel);
  }

  private read(channel: ReadonlyChannel<unknown>): unknown {
    return this.select === undefined
      ? channel.get()
      : this.select(channel.get() as never);
  }

  private publish(channel: ReadonlyChannel<unknown>): void {
    const next = this.read(channel);
    if (!Object.is(next, this.held)) {
      this.held = next;
      this.setValue(next);
    }
  }

  private follow(channel: ReadonlyChannel<unknown>): void {
    if (channel === this.channel || !this.isConnected) {
      return;
    }
    this.release?.();
    this.channel = channel;
    this.release = channel.subscribe(() => this.publish(channel));
  }
}

const bind = directive(ObserveDirective);

/** Typed face of the directive: `select` reads the channel's own value. */
const observe = <T, TSelected = T>(
  channel: ReadonlyChannel<T>,
  select?: (value: T) => TSelected,
): unknown => bind(channel, select as Select | undefined);

export default observe;
