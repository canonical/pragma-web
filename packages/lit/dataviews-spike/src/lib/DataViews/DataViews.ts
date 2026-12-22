import {
  createFilterInputs,
  isDataViewsProvider,
  readProviderHost,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { ContextProvider } from "@lit/context";
import { html, isServer, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";
import rootContext, {
  type AnyProvider,
  type RootScope,
} from "../context/rootContext.js";

/** The root: shares its provider and its scope with the parts inside it. */
@customElement("ds-data-views")
export default class DataViews extends LitElement {
  private readonly shared = new ContextProvider(this, {
    context: rootContext,
  });
  private releases: (() => void)[] = [];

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
    this.shared.setValue(
      provider === undefined
        ? undefined
        : {
            provider,
            inputs: createFilterInputs({ host: readProviderHost(provider) }),
            messages: resolveMessages(),
          },
    );
    this.attach();
  }

  get provider(): AnyProvider | undefined {
    return this.scope?.provider;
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
    return html`<slot></slot>`;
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
    this.releases = [scope.provider.observe(), scope.inputs.observe()];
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
