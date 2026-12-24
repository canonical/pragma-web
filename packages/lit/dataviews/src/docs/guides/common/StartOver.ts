import type { DataViewsStore } from "@canonical/dataviews-core";
import { html, LitElement, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { DataViewsResetController } from "../../../index.js";

/**
 * A reset of the whole collection, as an application writes one over the
 * binding's controller: a button that keeps its place, and the focus on it,
 * while there is nothing to reset. A cookbook example, not exported from the
 * package.
 */
export default class StartOver extends LitElement {
  @property({ attribute: false })
  store: DataViewsStore<object> | undefined;

  private readonly whole = new DataViewsResetController(this, () => this.store);

  /** In the page's own tree: its button takes the page's styles. */
  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  protected override render(): TemplateResult {
    const { resettable, reset } = this.whole;
    return html`<button
      type="button"
      aria-disabled=${String(!resettable)}
      @click=${resettable ? reset : undefined}
      >Start over</button
    >`;
  }
}

customElements.define("docs-start-over", StartOver);

declare global {
  interface HTMLElementTagNameMap {
    "docs-start-over": StartOver;
  }
}
