import type {
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import { ContextProvider } from "@lit/context";
import { html, isServer, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import createRootScope from "../context/createRootScope.js";
import rootContext, {
  type AnyProvider,
  type RootScope,
} from "../context/rootContext.js";
import DataViewsValueController from "../controllers/DataViewsValueController.js";
import styles from "./styles.css";

/** The root: shares its provider and its scope with the parts inside it. */
@customElement("ds-data-views")
export default class DataViews extends LitElement {
  static override styles = styles;

  private readonly shared = new ContextProvider(this, {
    context: rootContext,
  });
  private readonly said = new DataViewsValueController(
    this,
    () => this.scope?.announcer.state,
  );
  private releases: (() => void)[] = [];
  private givenMessages: Partial<DataViewsMessages> | undefined;
  // biome-ignore lint/suspicious/noExplicitAny: a custom element cannot carry type parameters
  private givenLabels: DataViewsLabels<any> | undefined;

  /**
   * Publishes the scope in the setter, not in an update: a part connected in
   * the same task, or rendered next on the server, reads it at once.
   */
  @property({ attribute: false })
  set provider(provider: AnyProvider | undefined) {
    if (provider === this.scope?.provider) {
      return;
    }
    if (provider !== undefined && !isDataViewsProvider(provider)) {
      throw new Error(
        "ds-data-views requires a provider created by createDataViewsProvider",
      );
    }
    this.detach();
    this.share(provider);
    this.attach();
  }

  get provider(): AnyProvider | undefined {
    return this.scope?.provider;
  }

  @property({ attribute: false })
  set messages(messages: Partial<DataViewsMessages> | undefined) {
    this.givenMessages = messages;
    this.share(this.provider);
  }

  get messages(): Partial<DataViewsMessages> | undefined {
    return this.givenMessages;
  }

  @property({ attribute: false })
  // biome-ignore lint/suspicious/noExplicitAny: a custom element cannot carry type parameters
  set labels(labels: DataViewsLabels<any> | undefined) {
    this.givenLabels = labels;
    this.share(this.provider);
  }

  // biome-ignore lint/suspicious/noExplicitAny: a custom element cannot carry type parameters
  get labels(): DataViewsLabels<any> | undefined {
    return this.givenLabels;
  }

  get scope(): RootScope | undefined {
    return this.shared.value;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.attach();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.detach();
  }

  override render() {
    return html`<slot></slot><div
        class="ds data-views-announcer"
        aria-live="polite"
        aria-relevant="additions"
      >${repeat(
        this.said.value ?? [],
        ({ id }) => id,
        ({ words }) => html`<p>${words.join(" ")}</p>`,
      )}</div>`;
  }

  private share(provider: AnyProvider | undefined): void {
    const { messages, labels } = this;
    this.shared.setValue(
      provider === undefined
        ? undefined
        : createRootScope(provider, { messages, labels }, this.scope),
    );
  }

  /** Never on the server, which may connect elements so context works. */
  private attach(): void {
    const { scope } = this;
    if (
      isServer ||
      !this.isConnected ||
      scope === undefined ||
      this.releases.length > 0
    ) {
      return;
    }
    this.releases = [
      scope.provider.observe(),
      scope.inputs.observe(),
      scope.announcer.observe(),
    ];
  }

  private detach(): void {
    for (const release of this.releases) {
      release();
    }
    this.releases = [];
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "ds-data-views": DataViews;
  }
}
