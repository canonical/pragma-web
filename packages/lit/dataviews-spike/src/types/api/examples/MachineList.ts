/**
 * An application's own renderer: a list in place of the table. The core's
 * row scopes hold the rows; this element decides only the markup.
 */

import { resolveDisplayStatus } from "@canonical/dataviews-core/bindings";
import {
  DataViewsController,
  DataViewsValueController,
} from "@canonical/dataviews-lit";
import { html, LitElement } from "lit";
import { customElement } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { machineCollection } from "./machines.js";

@customElement("app-machine-list")
export class MachineList extends LitElement {
  private readonly dataViews = new DataViewsController(this, machineCollection);
  private readonly answer = new DataViewsValueController(
    this,
    () => this.dataViews.scope?.store.answer.state,
  );
  private readonly query = new DataViewsValueController(
    this,
    () => this.dataViews.scope?.store.query.state,
  );

  protected override shouldUpdate(): boolean {
    return this.dataViews.scope !== undefined;
  }

  protected override render() {
    const { scope } = this.dataViews;
    const answer = this.answer.value;
    const query = this.query.value;
    if (scope === undefined || answer === undefined || query === undefined) {
      return html``;
    }
    const status = resolveDisplayStatus(query, answer);
    return html`<ul aria-label="Machines">
        ${repeat(
          answer.rows.entries,
          ({ id }) => id,
          ({ id, record }) =>
            html`<li>
              <button @click=${() => scope.store.visit.selection.toggle(id)}>
                ${record.hostname}
              </button>
            </li>`,
        )}
      </ul>
      ${status === null ? "" : html`<p>${status.status}</p>`}`;
  }
}

