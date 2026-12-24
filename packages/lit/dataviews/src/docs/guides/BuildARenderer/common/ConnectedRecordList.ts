import { machineCollection } from "@canonical/dataviews-core/testing";
import { DataViewsController } from "../../../../index.js";
import ScopedRecordList from "./ScopedRecordList.js";
import type { RecordListScope } from "./types.js";

/**
 * The connected twin: the same list, reading the `ds-data-views` around it
 * instead of taking a provider. The root observes the provider, so the twin
 * does not.
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default class ConnectedRecordList extends ScopedRecordList {
  private readonly dataViews = new DataViewsController(this, machineCollection);

  /** @throws On a server, outside every root. */
  protected override get scope(): RecordListScope | undefined {
    return this.dataViews.scope;
  }
}

customElements.define("docs-connected-record-list", ConnectedRecordList);

declare global {
  interface HTMLElementTagNameMap {
    "docs-connected-record-list": ConnectedRecordList;
  }
}
