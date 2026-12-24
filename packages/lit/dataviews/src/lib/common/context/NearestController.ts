import { type Context, ContextEvent } from "@lit/context";
import { isServer, type ReactiveController, type ReactiveElement } from "lit";

/** What an element asks for, and of whom. */
type Asked<TValue> = {
  /** The key the value is asked by. */
  readonly context: Context<unknown, TValue | undefined>;
  /** The tag of the element that answers: asked again once it is defined. */
  readonly provider: string;
  /** What is said, and thrown on a server, where nobody answers. */
  readonly describe: (host: Element) => string;
  /**
   * Whether the host does without an answer now, as an element with a
   * provider of its own does: it is then no fault to get none.
   */
  readonly isProvided?: () => boolean;
};

/** After the page's own scripts, which may still hand over a provider. */
const waitForPage = (): Promise<unknown> =>
  document.readyState === "complete"
    ? Promise.resolve()
    : new Promise((done) => {
        addEventListener("load", done, { once: true });
      });

/**
 * What the nearest element around a host shares under one key. It differs
 * from Lit's `ContextConsumer` where a part needs it to: it asks again once
 * the element that answers is defined, so definitions come in any order; it
 * asks on a server, where nothing is connected, as the value is first read;
 * an element moved inside one answerer is not updated; one moved out of
 * every answerer forgets the value; and an element nobody answers says so.
 */
export default class NearestController<TValue> implements ReactiveController {
  private answered = false;
  private reported = false;
  private held: TValue | undefined;
  private unsubscribe: (() => void) | undefined;

  /**
   * @param host - The element that asks, updated when the answer changes.
   * @param asked - What it asks for, and of whom.
   */
  constructor(
    private readonly host: ReactiveElement,
    private readonly asked: Asked<TValue>,
  ) {
    host.addController(this);
  }

  /** Undefined where nobody answers, and where the answer has not come. */
  get value(): TValue | undefined {
    if (isServer && !this.answered) {
      this.ask();
    }
    return this.held;
  }

  /**
   * @throws On a server, where nobody answers: nothing comes later there.
   */
  assertAnswered(): void {
    if (isServer && this.value === undefined && !this.answered) {
      throw new Error(this.asked.describe(this.host));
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
    value: TValue | undefined,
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
      new ContextEvent(this.asked.context, this.host, this.receive, !isServer),
    );
  }

  /** An element defined before its answerer asked one not listening yet. */
  private async askAgain(): Promise<void> {
    await customElements.whenDefined(this.asked.provider);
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
      this.asked.isProvided?.() !== true
    ) {
      this.reported = true;
      console.error(this.asked.describe(this.host));
    }
  }
}
