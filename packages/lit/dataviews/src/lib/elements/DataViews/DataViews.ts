import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import { ContextProvider } from "@lit/context";
import {
  html,
  isServer,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import createRootValue from "../../common/context/createRootValue.js";
import rootContext from "../../common/context/rootContext.js";
import type { RootValue } from "../../common/context/types.js";
import DataViewsElement from "../../common/elements/DataViewsElement.js";
import { ANNOUNCER, LAYERS } from "../../common/styles/constants.js";
import renderAnnouncer from "../../common/templates/renderAnnouncer.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsProps } from "./types.js";

/**
 * DataViews presents one collection of records with search, filters, sorting,
 * pagination and saved views around a renderer, such as a table or cards. Every
 * part reads and edits the same view, so each renderer shows the same query and
 * the same selection. Use it for machine inventories, order lists and audit
 * logs, where users narrow a large collection and act on what they find.
 *
 * The root: it puts one provider, and the words its parts speak, in their
 * reach. It draws its slot, for the parts and any markup, and one live region.
 *
 * @implements ds:apps.pattern.data_views
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViews
  extends DataViewsElement
  implements DataViewsProps
{
  static override readonly styles = [LAYERS, ANNOUNCER, unsafeCSS(hostSheet)];

  private readonly shared = new ContextProvider(this, { context: rootContext });
  private readonly said = new DataViewsValueController(
    this,
    () => this.shared.value?.announcer.state,
  );
  private given: DataViewsProps = {};
  private observed: RootValue | undefined;
  private releases: readonly (() => void)[] = [];
  /** Gives up the wait for the page's take-over, while the root waits. */
  private stopWaiting: (() => void) | undefined;

  /**
   * Each of the three shares what the root holds as it is set, not in an
   * update: a part connected in the same task, or rendered next on a server,
   * reads it at once.
   */
  @property({ attribute: false })
  set provider(provider: AnyDataViewsProvider | undefined) {
    this.share({ ...this.given, provider });
  }

  get provider(): AnyDataViewsProvider | undefined {
    return this.given.provider;
  }

  @property({ attribute: false })
  set messages(messages: Partial<DataViewsMessages> | undefined) {
    this.share({ ...this.given, messages });
  }

  get messages(): Partial<DataViewsMessages> | undefined {
    return this.given.messages;
  }

  @property({ attribute: false })
  set labels(labels: DataViewsLabels | undefined) {
    this.share({ ...this.given, labels });
  }

  get labels(): DataViewsLabels | undefined {
    return this.given.labels;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.requestUpdate();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.release();
  }

  /** A server runs this: what is no provider is refused as the root draws. */
  protected override willUpdate(_changed: PropertyValues): void {
    const { provider } = this.given;
    if (provider !== undefined && !isDataViewsProvider(provider)) {
      throw new Error(
        "<ds-data-views> requires a provider created by createDataViewsProvider",
      );
    }
  }

  protected override render(): TemplateResult {
    return html`<slot></slot>${renderAnnouncer(this.said.value ?? [])}`;
  }

  /**
   * After a drawing, and never as the root connects: see `PartElement`. Over
   * a server's page, after the parts that take it over have drawn too.
   */
  protected override updated(_changed: PropertyValues): void {
    this.stopWaiting?.();
    this.stopWaiting = DataViews.takeOver.wait(() => {
      this.stopWaiting = undefined;
      this.observe();
    });
  }

  private observe(): void {
    const value = this.isConnected ? this.shared.value : undefined;
    if (isServer || value === this.observed) {
      return;
    }
    this.release();
    this.observed = value;
    if (value !== undefined) {
      this.releases = [
        // The announcer first: a part may speak as it starts.
        value.announcer.observe(),
        value.provider.observe(),
        value.inputs.observe(),
      ];
    }
  }

  private share(given: DataViewsProps): void {
    this.given = given;
    const { provider, messages, labels } = given;
    this.shared.setValue(
      provider === undefined || !isDataViewsProvider(provider)
        ? undefined
        : createRootValue(provider, { messages, labels }, this.shared.value),
    );
  }

  private release(): void {
    this.stopWaiting?.();
    this.stopWaiting = undefined;
    for (const stop of this.releases) {
      stop();
    }
    this.releases = [];
    this.observed = undefined;
  }
}

customElements.define("ds-data-views", DataViews);
