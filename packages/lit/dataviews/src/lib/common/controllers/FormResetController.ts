import type { ReactiveController, ReactiveElement } from "lit";

/**
 * Follows the reset of a form a host draws. The browser empties the form's
 * controls and tells no control of it, so what the state says is made to
 * follow, and every control is drawn again as the state stands, also where
 * nothing of it changed. A reset the application prevents changes nothing.
 *
 * The event is heard in the host's own tree, since none leaves a shadow root,
 * and on its way down to the form, so an application that stops it there
 * hides nothing. What follows it waits for a task of its own: a press empties
 * the controls only after the event, and lets what is queued run between two
 * listeners, the last of which may still prevent it.
 */
export default class FormResetController implements ReactiveController {
  private readonly waiting = new Set<ReturnType<typeof setTimeout>>();

  /**
   * @param host - The element that draws the form.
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
    this.host.renderRoot.addEventListener("reset", this.follow, {
      capture: true,
    });
  }

  hostDisconnected(): void {
    this.host.renderRoot.removeEventListener("reset", this.follow, {
      capture: true,
    });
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
