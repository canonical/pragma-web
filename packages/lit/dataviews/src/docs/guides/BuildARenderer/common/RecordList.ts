import type { AnyDataViewsProvider } from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import { property } from "lit/decorators.js";
import ObserveController from "./ObserveController.js";
import ScopedRecordList from "./ScopedRecordList.js";
import type { RecordListProps, RecordListScope } from "./types.js";

/**
 * The standalone list: it takes its provider, observes it for as long as it
 * is in the page, and never reads a root around it.
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default class RecordList
  extends ScopedRecordList
  implements RecordListProps
{
  @property({ attribute: false })
  provider: AnyDataViewsProvider | undefined;

  constructor() {
    super();
    new ObserveController(this, () => this.provider);
  }

  /** @throws Over a value `createDataViewsProvider` did not make. */
  protected override get scope(): RecordListScope | undefined {
    const { provider } = this;
    if (provider !== undefined && !isDataViewsProvider(provider)) {
      throw new Error(
        "<docs-record-list> requires a provider created by createDataViewsProvider",
      );
    }
    return provider;
  }
}

customElements.define("docs-record-list", RecordList);

declare global {
  interface HTMLElementTagNameMap {
    "docs-record-list": RecordList;
  }
}
