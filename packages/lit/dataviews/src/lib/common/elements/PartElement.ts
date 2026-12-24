import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import { isDataViewsProvider } from "@canonical/dataviews-core/bindings";
import { moveFocus } from "@canonical/dataviews-core/focus";
import { isServer, type PropertyValues } from "lit";
import { property } from "lit/decorators.js";
import type { ProvidedProps } from "../../types.js";
import createRootValue from "../context/createRootValue.js";
import RootController from "../context/RootController.js";
import type { RootValue } from "../context/types.js";
import DataViewsElement from "./DataViewsElement.js";

/**
 * A part that can stand alone: its records are its own provider's, which wins
 * and makes it the root of what it draws, or else the nearest root's. With
 * neither it waits, drawing nothing and leaving a server's markup as it is.
 *
 * It also holds what every part does when scripts take over a server's page:
 * the first drawing is the server's, and only then is anything observed.
 */
export default class PartElement
  extends DataViewsElement
  implements ProvidedProps
{
  @property({ attribute: false })
  provider: AnyDataViewsProvider | undefined;

  @property({ attribute: false })
  messages: Partial<DataViewsMessages> | undefined;

  @property({ attribute: false })
  labels: DataViewsLabels | undefined;

  /**
   * Whether scripts run this part: false on a server, and for the one drawing
   * that takes over a server's markup, which must match it.
   */
  protected scripted = false;

  private readonly inherited = new RootController(
    this,
    () => this.provider !== undefined,
  );
  private own:
    | {
        readonly given: readonly unknown[];
        readonly value: RootValue;
      }
    | undefined;
  private placed = false;
  private wordsReported = false;
  private observed: RootValue | undefined;
  private releases: readonly (() => void)[] = [];
  /** What has the focus as a drawing starts, which may move or replace it. */
  private focused:
    | { readonly element: HTMLElement; readonly control: string | undefined }
    | undefined;

  /**
   * What the part draws from: its own root's value under a provider of its
   * own, else the nearest root's; undefined while it has neither.
   *
   * @throws When the provider given is not one `createDataViewsProvider` made.
   */
  protected get scope(): RootValue | undefined {
    const { provider, messages, labels } = this;
    if (provider === undefined) {
      return this.inherited.value;
    }
    if (!isDataViewsProvider(provider)) {
      throw new Error(
        `<${this.localName}> requires a provider created by createDataViewsProvider`,
      );
    }
    const given = [provider, messages, labels];
    if (!this.own?.given.every((one, at) => one === given[at])) {
      this.own = {
        given,
        value: createRootValue(provider, { messages, labels }, this.own?.value),
      };
    }
    return this.own.value;
  }

  /** Whether the part is the root of what it draws. */
  protected get isOwnRoot(): boolean {
    return this.provider !== undefined;
  }

  /** What holds the part's controls: where focus is looked for and moved. */
  protected get innerRoot(): Element | null {
    return this.renderRoot.querySelector(":not(style)");
  }

  override connectedCallback(): void {
    if (!this.placed) {
      this.placed = true;
      // A shadow root found before Lit makes one is a server's: the first
      // drawing takes it over. Without one there is nothing to match.
      this.scripted = this.shadowRoot === null;
    }
    super.connectedCallback();
    if (this.hasUpdated) {
      this.requestUpdate();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.release();
  }

  /**
   * Nothing is drawn, and above all nothing is hydrated, before there is
   * something to draw from. A part that lost it is drawn once more, empty.
   */
  protected override shouldUpdate(_changed: PropertyValues): boolean {
    return this.scope !== undefined || this.hasUpdated;
  }

  /** A server runs this and no `shouldUpdate`, and nothing comes later there. */
  protected override willUpdate(_changed: PropertyValues): void {
    if (this.provider === undefined) {
      this.inherited.assertAnswered();
      if (
        !this.wordsReported &&
        (this.messages !== undefined || this.labels !== undefined)
      ) {
        this.wordsReported = true;
        console.warn(
          `<${this.localName}> was given messages or labels and no provider: they are ignored, and the words are those of the root around it.`,
        );
      }
    }
  }

  protected override update(changed: PropertyValues): void {
    const active = this.shadowRoot?.activeElement;
    this.focused =
      active instanceof HTMLElement
        ? {
            element: active,
            control:
              active.closest<HTMLElement>("[data-control]")?.dataset.control,
          }
        : undefined;
    super.update(changed);
  }

  protected override updated(_changed: PropertyValues): void {
    this.observe();
    this.keepFocus();
    if (!this.scripted) {
      // The server's page is drawn and taken over: scripts run from here on.
      this.scripted = true;
      this.requestUpdate();
    }
  }

  /**
   * Give the focus back where a drawing took it: an element moved among its
   * siblings loses it, and so does one drawn again as another element, as a
   * link that becomes a button is. That one is found by its control's id.
   */
  private keepFocus(): void {
    const { focused, innerRoot } = this;
    this.focused = undefined;
    const active = this.ownerDocument.activeElement;
    const isLost =
      this.shadowRoot?.activeElement == null &&
      (active === null ||
        active === this.ownerDocument.body ||
        active === this);
    if (focused === undefined || !isLost) {
      return;
    }
    if (focused.element.isConnected) {
      focused.element.focus();
    } else if (focused.control !== undefined && innerRoot !== null) {
      moveFocus(innerRoot, { kind: "control", id: focused.control });
    }
  }

  /**
   * Follow what the part draws from, once it has drawn: observing sooner
   * would take the links from a first drawing that must be the server's.
   */
  private observe(): void {
    const scope = this.isConnected ? this.scope : undefined;
    if (isServer || scope === this.observed) {
      return;
    }
    this.release();
    this.observed = scope;
    if (scope !== undefined) {
      this.releases = [
        scope.provider.observe(),
        // A part's own records and announcer are observed once, by the part.
        ...(this.isOwnRoot
          ? [scope.inputs.observe(), scope.announcer.observe()]
          : []),
      ];
    }
  }

  private release(): void {
    for (const stop of this.releases) {
      stop();
    }
    this.releases = [];
    this.observed = undefined;
  }
}

// Taking over a server's page is two drawings by design: the server's, then
// the scripted one, asked for as the first ends.
PartElement.disableWarning?.("change-in-update");
