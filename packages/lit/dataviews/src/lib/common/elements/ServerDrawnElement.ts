import type { PropertyValues } from "lit";
import DataViewsElement from "./DataViewsElement.js";

/**
 * An element a server may have drawn: when scripts take over a server's
 * page its first drawing is the server's, and only the next one is the
 * scripts' own.
 */
export default class ServerDrawnElement extends DataViewsElement {
  /**
   * Whether scripts run this element: false on a server, and for the one
   * drawing that takes over a server's markup, which must match it.
   */
  protected scripted = false;

  private placed = false;

  override connectedCallback(): void {
    if (!this.placed) {
      this.placed = true;
      // A shadow root found before Lit makes one is a server's: the first
      // drawing takes it over. Without one there is nothing to match.
      this.scripted = this.shadowRoot === null;
    }
    super.connectedCallback();
  }

  protected override updated(_changed: PropertyValues): void {
    if (!this.scripted) {
      // The server's page is drawn and taken over: scripts run from here on.
      this.scripted = true;
      this.requestUpdate();
    }
  }
}

// Taking over a server's page is two drawings by design: the server's, then
// the scripted one, asked for as the first ends.
ServerDrawnElement.disableWarning?.("change-in-update");
