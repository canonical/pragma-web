import type { ReactiveController, ReactiveElement } from "lit";

/** The element that has the focus, through every shadow root. */
const readActive = (document: Document): HTMLElement | null => {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement != null) {
    active = active.shadowRoot.activeElement;
  }
  return active === document.body ? null : (active as HTMLElement | null);
};

/** Whether an element stands in a host's own tree or in its shadow root. */
const isWithin = (element: Node, host: Element): boolean => {
  let at: Node | null = element;
  while (at !== null && at !== host) {
    at = at.parentNode ?? (at instanceof ShadowRoot ? at.host : null);
  }
  return at === host;
};

/**
 * Hands the focus back when a part of a host leaves with the focus inside
 * it: to where the focus was before it came into the host. What a host
 * shows in its slots counts as inside.
 */
export default class FocusReturnController implements ReactiveController {
  /** Where the focus last was outside the host. */
  private origin: HTMLElement | null = null;
  /** Whether the focus was inside the host as a drawing started. */
  private held = false;

  /**
   * @param host - The element whose part comes and goes.
   * @param readPart - Reads the part, once drawn; null while it is not.
   */
  constructor(
    private readonly host: ReactiveElement,
    private readonly readPart: () => Element | null,
  ) {
    host.addController(this);
  }

  hostConnected(): void {
    this.host.ownerDocument.addEventListener("focusin", this.note, true);
  }

  hostDisconnected(): void {
    this.host.ownerDocument.removeEventListener("focusin", this.note, true);
    this.origin = null;
  }

  hostUpdate(): void {
    const active = readActive(this.host.ownerDocument);
    this.held = active !== null && isWithin(active, this.host);
  }

  hostUpdated(): void {
    const { held, origin } = this;
    this.held = false;
    if (held && this.readPart() === null && origin?.isConnected === true) {
      origin.focus();
    }
  }

  private readonly note = (): void => {
    const active = readActive(this.host.ownerDocument);
    if (active !== null && !isWithin(active, this.host)) {
      this.origin = active;
    }
  };
}
