/** A page whose application element is defined first, then the table, the root
 * and the menu, each when the test says so. */
import { createCollection } from "@canonical/dataviews-core";
import { html, LitElement } from "lit";
import { DataViewsController } from "../lib/context/RootConsumer.js";

const collection = createCollection({
  identify: (item: { readonly id: string }) => item.id,
  fields: [{ field: "id", kind: "text" }],
});

customElements.define(
  "app-early",
  class extends LitElement {
    private readonly dataViews = new DataViewsController(this, collection);
    override render() {
      return html`${this.dataViews.scope?.provider.store.result.state.get().rows.ids.join()}`;
    }
  },
);

Object.assign(window, {
  early: {
    collection,
    defineRoot: () => import("../lib/DataViews/DataViews.js"),
    defineTable: () => import("../lib/DataTable/DataTable.js"),
    defineMenu: () =>
      import("../lib/DataTableSettingsMenu/DataTableSettingsMenu.js"),
    loadLab: () => import("./lab.js"),
  },
});
