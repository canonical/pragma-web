import type { ReactiveController, ReactiveControllerHost } from "lit";

/** What runs only while it is observed: a provider, or a list's row scopes. */
type Observable = { readonly observe: () => () => void };

/**
 * Observes something for as long as its host is in the page: from the end of
 * the host's first drawing, and again when the host is put back. A server
 * runs none of its methods, so nothing starts there.
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default class ObserveController implements ReactiveController {
  private connected = false;
  private drawn = false;
  private observed: Observable | undefined;
  private release: (() => void) | undefined;

  /**
   * @param host - The element that draws what is observed.
   * @param readObservable - Reads what to observe, after every drawing, so
   * another provider is followed; undefined while there is none.
   */
  constructor(
    private readonly host: ReactiveControllerHost,
    private readonly readObservable: () => Observable | undefined,
  ) {
    host.addController(this);
  }

  hostConnected(): void {
    this.connected = true;
    // The first drawing over a server's page must be the server's, and
    // observing can change what is drawn: before it, wait.
    if (this.drawn) {
      this.follow();
    }
  }

  async hostUpdated(): Promise<void> {
    await this.host.updateComplete;
    this.drawn = true;
    this.follow();
  }

  hostDisconnected(): void {
    this.connected = false;
    this.follow();
  }

  private follow(): void {
    const next = this.connected ? this.readObservable() : undefined;
    if (next !== this.observed) {
      this.release?.();
      this.observed = next;
      this.release = next?.observe();
    }
  }
}
