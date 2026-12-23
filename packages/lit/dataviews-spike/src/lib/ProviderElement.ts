import { watchDestinations } from "@canonical/dataviews-core/bindings";
import { adoptStyles, LitElement, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import createRootScope from "./context/createRootScope.js";
import RootConsumer from "./context/RootConsumer.js";
import type { AnyProvider, RootScope } from "./context/rootContext.js";
// The root is defined before any part: a part upgraded first asks a parent
// that is not listening yet, and is never answered.
import "./DataViews/DataViews.js";
import DataViewsValueController from "./controllers/DataViewsValueController.js";

/** One replay for each control the reader moved from what the server sent. */
const listEarlyEdits = (root: ShadowRoot | null): readonly (() => void)[] => {
  const replays: (() => void)[] = [];
  const change = () => new Event("change", { bubbles: true });
  for (const input of root?.querySelectorAll("input") ?? []) {
    const { checked, value } = input;
    if (value !== input.defaultValue && input.type !== "checkbox") {
      replays.push(() => {
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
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
   * Undefined reads the root around it.
   */
  @property({ attribute: false })
  provider?: AnyProvider;

  /** Whether scripts have taken over; false in the render that hydrates. */
  @state()
  protected hydrated = false;

  private readonly inherited = new RootConsumer(
    this,
    () => this.provider !== undefined,
  );

  protected readonly query = new DataViewsValueController(
    this,
    () => this.source?.store.query.state,
  );
  protected readonly result = new DataViewsValueController(
    this,
    () => this.source?.store.result.state,
  );
  /** Where the links go can move while the query stands. */
  protected readonly destinations = new DataViewsValueController(this, () =>
    this.readDestinations(),
  );

  private own: RootScope | undefined;
  private watched:
    | {
        readonly provider: AnyProvider;
        readonly ticks: ReturnType<typeof watchDestinations>;
      }
    | undefined;
  private replays: readonly (() => void)[] = [];
  private observed: AnyProvider | undefined;
  private release: (() => void) | undefined;

  /** The provider in force. */
  protected get source(): AnyProvider | undefined {
    return this.provider ?? this.inherited.value?.provider;
  }

  /** The enclosing root's scope; one of its own under an explicit provider. */
  protected get scope(): RootScope | undefined {
    const { provider } = this;
    if (provider === undefined) {
      return this.inherited.value;
    }
    if (this.own?.provider !== provider) {
      this.own = createRootScope(provider);
    }
    return this.own;
  }

  /**
   * Nothing is drawn, and above all nothing is hydrated, before a provider
   * arrives: hydrating an empty render over a full table throws. A part that
   * lost its provider is drawn once more, empty.
   */
  protected override shouldUpdate(_changed: PropertyValues): boolean {
    return this.source !== undefined || this.hasUpdated;
  }

  /** The server runs this one alone, and would draw nothing without a word. */
  protected override willUpdate(_changed: PropertyValues): void {
    if (this.provider === undefined) {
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

  private readDestinations() {
    const provider = this.source;
    if (provider !== undefined && provider !== this.watched?.provider) {
      this.watched = { provider, ticks: watchDestinations(provider) };
    }
    return provider === undefined ? undefined : this.watched?.ticks;
  }

  private observeSource(): void {
    const { source } = this;
    if (source === this.observed || !this.isConnected) {
      return;
    }
    this.release?.();
    this.observed = source;
    const releases = [
      source?.observe(),
      this.provider === undefined ? undefined : this.scope?.inputs.observe(),
    ];
    this.release = () => {
      for (const release of releases) {
        release?.();
      }
    };
  }
}
