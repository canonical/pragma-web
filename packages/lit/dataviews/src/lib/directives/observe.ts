import type { ReadonlyChannel } from "@canonical/dataviews-core";
import { isServer } from "lit";
import { AsyncDirective, directive } from "lit/async-directive.js";
import type { Observed } from "./types.js";

/** Reads what is written of a channel's value. */
type Select = (value: never) => unknown;

/**
 * One place of a template bound to one channel: it subscribes while the place
 * is in the page, and a publication writes that place alone.
 */
class ObserveDirective extends AsyncDirective {
  private channel: ReadonlyChannel<unknown> | undefined;
  private select: Select | undefined;
  private release: (() => void) | undefined;
  private written: unknown;

  render(channel: ReadonlyChannel<unknown>, select?: Select): unknown {
    this.select = select;
    const value = this.read(channel);
    // A server subscribes to nothing: nothing there ever stops it.
    if (!isServer) {
      this.follow(channel);
    }
    this.written = value;
    return value;
  }

  protected override disconnected(): void {
    this.release?.();
    this.release = undefined;
  }

  /** Back in the page: what moved meanwhile is written, once. */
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
    if (!Object.is(next, this.written)) {
      this.written = next;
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

/**
 * Bind one place in a template to a channel: a change writes that place and
 * updates no element. It is how a cell draws its row's `selected`.
 *
 * @param channel - The channel followed while the place is in the page.
 * @param select - Reads what is written there; the value itself when left out,
 * so a boolean is written as "true" or "false".
 * @returns What a template takes in the place of a value.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default function observe<TValue, TSelected = TValue>(
  channel: ReadonlyChannel<TValue>,
  select?: (value: TValue) => TSelected,
): Observed {
  // The brand is this function's own: nothing else makes an `Observed`.
  return bind(channel, select as Select | undefined) as Observed;
}
