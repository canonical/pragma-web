import type { ReactiveController, ReactiveElement } from "lit";

/**
 * Follows the reset of a form a host draws, or stands in. The browser empties
 * the form's controls and tells no control of it, so what the state says is
 * made to follow, and every control is drawn again as the state stands, also
 * where nothing of it changed. A reset the application prevents changes
 * nothing.
 *
 * The event is heard in the tree the host draws and in the one it stands in,
 * since none leaves a shadow root nor enters one, and on its way down to the
 * form, so an application that stops it there hides nothing. What follows it
 * waits for a task of its own: a press empties the controls only after the
 * event, and lets what is queued run between two listeners, the last of which
 * may still prevent it.
 */
export default class FormResetController implements ReactiveController {
  /** The trees listened to, while the host is connected. */
  private trees: readonly Node[] = [];
  private readonly waiting = new Set<ReturnType<typeof setTimeout>>();

  /**
   * @param host - The element that draws the form, or stands in it.
   * @param isFollowed - Whether a form that is reset is one to follow.
   * @param clear - Has the state stand as an emptied form shows it.
   */
  constructor(
    private readonly host: ReactiveElement,
    private readonly isFollowed: (form: HTMLFormElement) => boolean,
    private readonly clear: (form: HTMLFormElement) => void,
  ) {
    host.addController(this);
  }

  hostConnected(): void {
    this.trees = [this.host.renderRoot, this.host.getRootNode()];
    for (const tree of this.trees) {
      tree.addEventListener("reset", this.follow, { capture: true });
    }
  }

  hostDisconnected(): void {
    for (const tree of this.trees) {
      tree.removeEventListener("reset", this.follow, { capture: true });
    }
    this.trees = [];
    for (const task of this.waiting) {
      clearTimeout(task);
    }
    this.waiting.clear();
  }

  private readonly follow = (event: Event): void => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !this.isFollowed(form)) {
      return;
    }
    const task = setTimeout(() => {
      this.waiting.delete(task);
      if (!event.defaultPrevented) {
        this.clear(form);
        this.host.requestUpdate();
      }
    });
    this.waiting.add(task);
  };
}
