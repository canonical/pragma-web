import {
  type FocusListener,
  type WatchFocusOptions,
  watchFocus,
} from "@canonical/dataviews-core/focus";
import type { ReactiveController, ReactiveControllerHost } from "lit";

/**
 * Tells a machine where focus is among the controls of one part of a host,
 * for as long as that part is drawn and the host connected: it starts once
 * the part is on the page, and starts over when another element takes the
 * part's place.
 */
export default class FocusWatchController implements ReactiveController {
  private watched:
    | { readonly part: Element; readonly stop: () => void }
    | undefined;

  /**
   * @param host - The element that draws the part.
   * @param readPart - Reads the part, once drawn; null while it is not.
   * @param listener - What is told: a machine, or what stands before one.
   * @param options - Which moment the machine needs.
   */
  constructor(
    host: ReactiveControllerHost,
    private readonly readPart: () => Element | null,
    private readonly listener: FocusListener,
    private readonly options: WatchFocusOptions = {},
  ) {
    host.addController(this);
  }

  hostUpdated(): void {
    const part = this.readPart();
    if (part === this.watched?.part) {
      return;
    }
    this.watched?.stop();
    this.watched =
      part === null
        ? undefined
        : { part, stop: watchFocus(part, this.listener, this.options) };
  }

  hostDisconnected(): void {
    this.watched?.stop();
    this.watched = undefined;
  }
}
