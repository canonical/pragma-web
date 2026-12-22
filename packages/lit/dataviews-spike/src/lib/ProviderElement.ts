import type { DataViewsState } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import { adoptStyles, isServer, LitElement, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import RootConsumer from "./context/RootConsumer.js";
import type { AnyProvider, RootScope } from "./context/rootContext.js";
// The root is defined before any part: a part upgraded first asks a parent
// that is not listening yet, and is never answered.
import "./DataViews/DataViews.js";
import ChannelController from "./controllers/ChannelController.js";

/** One replay for each control the reader moved from what the server sent. */
const listEarlyEdits = (root: ShadowRoot | null): readonly (() => void)[] => {
  const replays: (() => void)[] = [];
  const change = () => new Event("change", { bubbles: true });
  for (const input of root?.querySelectorAll("input") ?? []) {
    const { checked } = input;
    if (checked !== input.defaultChecked) {
      replays.push(() => {
        input.checked = checked;
        input.dispatchEvent(change());
      });
    }
  }
  for (const select of root?.querySelectorAll("select") ?? []) {
    const { value } = select;
    if (select.selectedOptions[0]?.defaultSelected === false) {
      replays.push(() => {
        select.value = value;
        select.dispatchEvent(change());
      });
    }
  }
  return replays;
};

/**
 * What every part of the binding shares: its provider, from the property or
 * else from the root around it, observed while the element is connected.
 */
export default class ProviderElement extends LitElement {
  /**
   * An explicit provider wins over the root's: a part used on its own.
   * Assigning it undefined says that it will come later, so the part waits.
   */
  @property({ attribute: false, noAccessor: true })
  set provider(provider: AnyProvider | undefined) {
    const previous = this.given;
    this.given = provider;
    this.assigned = true;
    this.requestUpdate("provider", previous);
  }
  get provider(): AnyProvider | undefined {
    return this.given;
  }
  private given: AnyProvider | undefined;
  private assigned = false;

  /** Whether scripts have taken over; false in the render that hydrates. */
  @state()
  protected hydrated = false;

  private readonly inherited = new RootConsumer(this);

  protected readonly query = new ChannelController<DataViewsState>(
    this,
    () => this.source?.state,
  );

  private readonly words = resolveMessages();
  private replays: readonly (() => void)[] = [];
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
    this.assertProvided();
    return this.source !== undefined;
  }

  /** The server runs this one alone, and would draw nothing without a word. */
  protected override willUpdate(_changed: PropertyValues): void {
    this.assertProvided();
  }

  private assertProvided(): void {
    // Nothing comes later on a server, so there an unset provider throws too.
    if (
      this.provider === undefined &&
      this.isConnected !== false &&
      (isServer || !this.assigned)
    ) {
      this.inherited.assertAnswered();
    }
  }

  /**
   * Hydration writes every bound property, so a box ticked before scripts ran
   * would be unticked in silence. Its edit is read first and replayed after.
   */
  protected override update(changed: PropertyValues): void {
    const drawn = this.hasUpdated ? null : this.shadowRoot;
    this.replays = listEarlyEdits(drawn);
    try {
      super.update(changed);
    } catch (error) {
      if (drawn === null) {
        throw error;
      }
      // The provider moved before this part hydrated, so its markup is of an
      // earlier state, and a failed hydration leaves both: draw it again.
      console.warn(`<${this.localName}> was drawn again, not hydrated`, error);
      drawn.replaceChildren();
      const { elementStyles } = this.constructor as typeof LitElement;
      adoptStyles(drawn, elementStyles);
      super.update(changed);
    }
  }

  protected override firstUpdated(): void {
    this.hydrated = true;
    this.observeSource();
    // A task later, once every part has hydrated: each hydrates on its own,
    // over markup of one state, and a replay moves that state.
    const { replays } = this;
    if (replays.length > 0) {
      setTimeout(() => {
        for (const replay of replays) {
          replay();
        }
      });
    }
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
