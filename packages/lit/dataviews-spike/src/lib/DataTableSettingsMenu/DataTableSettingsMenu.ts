import { ContextEvent } from "@lit/context";
import { html, isServer, LitElement } from "lit";
import { customElement } from "lit/decorators.js";
import settingsContext, {
  type TableSettings,
} from "../context/settingsContext.js";

/** Stands in for the settings menu: it names the table and its columns. */
@customElement("ds-data-table-settings-menu")
export default class DataTableSettingsMenu extends LitElement {
  private settings: TableSettings | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    this.ask();
  }

  protected override willUpdate(): void {
    if (isServer) {
      this.ask();
    }
  }

  override render() {
    const { settings } = this;
    return html`<button>${settings?.table}: ${settings?.columns.join(", ")}</button>`;
  }

  private ask(): void {
    this.dispatchEvent(
      new ContextEvent(
        settingsContext,
        this,
        (settings) => {
          if (settings !== this.settings) {
            this.settings = settings;
            this.requestUpdate();
          }
        },
        !isServer,
      ),
    );
  }
}
