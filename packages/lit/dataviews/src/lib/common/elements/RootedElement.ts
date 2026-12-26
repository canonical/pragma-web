import { moveFocus } from "@canonical/dataviews-core/focus";
import { isServer, type PropertyValues } from "lit";
import RootController from "../context/RootController.js";
import type { RootValue } from "../context/types.js";
import ServerDrawnElement from "./ServerDrawnElement.js";

/**
 * A part of a root: its records are the nearest root's. Outside every root it
 * waits, drawing nothing and leaving a server's markup as it is.
 *
 * Where scripts take over a server's page, the first drawing is the
 * server's, and only then is anything observed: once every element of the
 * page that is taking over has drawn, since a provider observed spells
 * other links than the server's.
 */
export default class RootedElement extends ServerDrawnElement {
  private readonly inherited = new RootController(this, () => this.isOwnRoot);
  private observed: RootValue | undefined;
  private releases: readonly (() => void)[] = [];
  /** Gives up the wait for the page's take-over, while the part waits. */
  private stopWaiting: (() => void) | undefined;
  /**
   * What has the focus as a drawing starts, which may move or replace it: the
   * element, its control's id, and the shadow root's own child that holds it.
   */
  private focused:
    | {
        readonly element: HTMLElement;
        readonly control: string | undefined;
        readonly holder: Element | undefined;
      }
    | undefined;

  /** What the part draws from: the nearest root's value; undefined in none. */
  protected get scope(): RootValue | undefined {
    return this.inherited.value;
  }

  /** Whether the part is the root of what it draws. */
  protected get isOwnRoot(): boolean {
    return false;
  }

  /** What holds the part's controls: where focus is looked for and moved. */
  protected get innerRoot(): Element | null {
    return this.renderRoot.querySelector(":not(style)");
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

  /**
   * Nothing is drawn, and above all nothing is hydrated, before there is
   * something to draw from. A part that lost it is drawn once more, empty.
   */
  protected override shouldUpdate(_changed: PropertyValues): boolean {
    return this.scope !== undefined || this.hasUpdated;
  }

  /** A server runs this and no `shouldUpdate`, and nothing comes later there. */
  protected override willUpdate(_changed: PropertyValues): void {
    if (!this.isOwnRoot) {
      this.inherited.assertAnswered();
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
            holder: [...this.renderRoot.children].find((child) =>
              child.contains(active),
            ),
          }
        : undefined;
    super.update(changed);
  }

  protected override updated(changed: PropertyValues): void {
    this.stopWaiting?.();
    this.stopWaiting = RootedElement.takeOver.wait(() => {
      this.stopWaiting = undefined;
      this.observe();
    });
    this.keepFocus();
    super.updated(changed);
  }

  /**
   * Give the focus back where a drawing took it: an element moved among its
   * siblings loses it, and so does one drawn again as another element, as a
   * link that becomes a button is. That one is found by its control's id, in
   * what held the first while that stands: a dialog beside the inner root has
   * controls of the same ids.
   */
  private keepFocus(): void {
    const { focused } = this;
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
      return;
    }
    const part =
      focused.holder?.isConnected === true ? focused.holder : this.innerRoot;
    if (focused.control !== undefined && part !== null) {
      moveFocus(part, { kind: "control", id: focused.control });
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
    this.stopWaiting?.();
    this.stopWaiting = undefined;
    for (const stop of this.releases) {
      stop();
    }
    this.releases = [];
    this.observed = undefined;
  }
}
