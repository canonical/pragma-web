import { ContextEvent } from "@lit/context";
import { isServer, type ReactiveController, type ReactiveElement } from "lit";
import rootContext from "./rootContext.js";
import type { RootValue } from "./types.js";

const ROOT = "ds-data-views";

/** After the page's own scripts, which may still hand over a provider. */
const waitForPage = (): Promise<unknown> =>
  document.readyState === "complete"
    ? Promise.resolve()
    : new Promise((done) => {
        addEventListener("load", done, { once: true });
      });

/**
 * What the nearest root shares, for one element. It differs from Lit's
 * `ContextConsumer` where a part needs it to: it asks again once
 * `ds-data-views` is defined, so definitions come in any order; it asks on a
 * server, where nothing is connected, as the value is first read; an element
 * moved inside one root is not updated; one moved out of every root forgets
 * the value; and an element in no root says so.
 */
export default class RootController implements ReactiveController {
  private answered = false;
  private reported = false;
  private held: RootValue | undefined;
  private unsubscribe: (() => void) | undefined;

  /**
   * @param host - The element that asks, updated when the answer changes.
   * @param isProvided - Whether the host does without a root now, as an
   * element with a provider of its own does: it is then no fault to be in
   * none.
   */
  constructor(
    private readonly host: ReactiveElement,
    private readonly isProvided: () => boolean = () => false,
  ) {
    host.addController(this);
  }

  /** Undefined outside every root, and in a root that has no provider yet. */
  get value(): RootValue | undefined {
    if (isServer && !this.answered) {
      this.ask();
    }
    return this.held;
  }

  /**
   * @throws On a server, outside every root: no root comes later there.
   */
  assertAnswered(): void {
    if (isServer && this.value === undefined && !this.answered) {
      throw new Error(this.describe());
    }
  }

  hostConnected(): void {
    this.answered = false;
    this.ask();
    if (this.answered) {
      return;
    }
    if (this.held !== undefined) {
      this.held = undefined;
      this.host.requestUpdate();
    }
    void this.askAgain();
  }

  hostDisconnected(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private readonly receive = (
    value: RootValue | undefined,
    unsubscribe?: () => void,
  ): void => {
    if (this.unsubscribe !== unsubscribe) {
      this.unsubscribe?.();
    }
    this.unsubscribe = unsubscribe;
    this.answered = true;
    if (value !== this.held) {
      this.held = value;
      if (!isServer) {
        this.host.requestUpdate();
      }
    }
  };

  private ask(): void {
    this.host.dispatchEvent(
      new ContextEvent(rootContext, this.host, this.receive, !isServer),
    );
  }

  /** An element defined before the root asked a parent not listening yet. */
  private async askAgain(): Promise<void> {
    await customElements.whenDefined(ROOT);
    if (this.host.isConnected && !this.answered) {
      this.ask();
    }
    await waitForPage();
    // A task more: a page that imports an element late, then hands over its
    // provider, does the second after the element has connected.
    await new Promise((done) => setTimeout(done));
    if (
      this.host.isConnected &&
      !this.answered &&
      !this.reported &&
      !this.isProvided()
    ) {
      this.reported = true;
      console.error(this.describe());
    }
  }

  private describe(): string {
    return `<${this.host.localName}> has no provider: it is in no <${ROOT}> and was given none. It draws nothing until it has one.`;
  }
}
