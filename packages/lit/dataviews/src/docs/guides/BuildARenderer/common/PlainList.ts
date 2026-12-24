import type { AnyDataViewsProvider } from "@canonical/dataviews-core";
import { html, LitElement, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { DataViewsValueController } from "../../../../index.js";
import ObserveController from "./ObserveController.js";
import type { PlainListProps } from "./types.js";

/**
 * The smallest renderer: one list item per row on the page, named by
 * `nameRecord`.
 *
 * It observes the provider for as long as it is in the page, which starts the
 * source, and reads the store's result, which draws it again each time the
 * result changes.
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default class PlainList extends LitElement implements PlainListProps {
  @property({ attribute: false })
  provider: AnyDataViewsProvider | undefined;

  @property()
  label = "";

  @property({ attribute: false })
  nameRecord: ((record: never) => string) | undefined;

  private readonly result = new DataViewsValueController(
    this,
    () => this.provider?.store.result.state,
  );

  constructor() {
    super();
    // The first observer starts the source; leaving the page stops it.
    new ObserveController(this, () => this.provider);
  }

  /**
   * Until the page has set both, the list waits, and leaves a server's markup.
   * One that has drawn and loses its provider is drawn once more, empty, and
   * the provider is let go.
   */
  protected override shouldUpdate(): boolean {
    return (
      this.hasUpdated ||
      (this.provider !== undefined && this.nameRecord !== undefined)
    );
  }

  protected override render(): TemplateResult | typeof nothing {
    const { nameRecord } = this;
    const result = this.result.value;
    if (nameRecord === undefined || result === undefined) {
      return nothing;
    }
    return html`<ul aria-label=${this.label}>${repeat(
      result.rows.entries,
      ({ id }) => id,
      ({ record }) => html`<li>${nameRecord(record as never)}</li>`,
    )}</ul>`;
  }
}

customElements.define("docs-plain-list", PlainList);

declare global {
  interface HTMLElementTagNameMap {
    "docs-plain-list": PlainList;
  }
}
