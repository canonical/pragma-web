import type { DataViewsState } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import { ContextConsumer } from "@lit/context";
import { LitElement, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import rootContext, {
  type AnyProvider,
  type RootScope,
} from "./context/rootContext.js";
// The root is defined before any part: a part upgraded first asks a parent
// that is not listening yet, and is never answered.
import "./DataViews/DataViews.js";
import ChannelController from "./controllers/ChannelController.js";

/**
 * What every part of the binding shares: its provider, from the property or
 * else from the root around it, observed while the element is connected.
 */
export default class ProviderElement extends LitElement {
  /** An explicit provider wins over the root's: a part used on its own. */
  @property({ attribute: false })
  provider?: AnyProvider;

  /** Whether scripts have taken over; false in the render that hydrates. */
  @state()
  protected hydrated = false;

  private readonly inherited = new ContextConsumer(this, {
    context: rootContext,
    subscribe: true,
  });

  protected readonly query = new ChannelController<DataViewsState>(
    this,
    () => this.source?.state,
  );

  private readonly words = resolveMessages();
  private observed: AnyProvider | undefined;
  private release: (() => void) | undefined;

  /** The provider in force. */
  protected get source(): AnyProvider | undefined {
    return this.provider ?? this.inherited.value?.provider;
  }

  /** The enclosing root's scope, unless an explicit provider overrides it. */
  protected get root(): RootScope | undefined {
    return this.provider === undefined ? this.inherited.value : undefined;
  }

  protected get messages() {
    return this.root?.messages ?? this.words;
  }

  /**
   * Nothing is drawn, and above all nothing is hydrated, before a provider
   * arrives: hydrating an empty render over a full table throws.
   */
  protected override shouldUpdate(_changed: PropertyValues): boolean {
    return this.source !== undefined;
  }

  protected override firstUpdated(): void {
    this.hydrated = true;
  }

  protected override updated(): void {
    this.observeSource();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.requestUpdate();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.release?.();
    this.release = undefined;
    this.observed = undefined;
  }

  private observeSource(): void {
    const { source } = this;
    if (source === this.observed || !this.isConnected) {
      return;
    }
    this.release?.();
    this.observed = source;
    this.release = source?.observe();
  }
}
