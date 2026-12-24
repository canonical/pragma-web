import type { AnyDataViewsProvider } from "@canonical/dataviews-core";
import {
  createRowScopes,
  type RowScopes,
} from "@canonical/dataviews-core/bindings";
import {
  isServer,
  type ReactiveController,
  type ReactiveControllerHost,
} from "lit";

/**
 * The row scopes of one table: one registry for a provider and a list of
 * fields, made again for another of either. It is observed once the host has
 * drawn and while it is connected, never by a server, and the host is updated
 * when the rows on the page change.
 */
export default class RowScopesController implements ReactiveController {
  private held:
    | {
        readonly provider: AnyDataViewsProvider;
        readonly key: string;
        readonly scopes: RowScopes<object>;
      }
    | undefined;
  private observed: RowScopes<object> | undefined;
  private releases: readonly (() => void)[] = [];
  private connected = false;

  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this);
  }

  /**
   * @param provider - The provider whose rows the table shows.
   * @param fields - The fields its cells read, in any order.
   * @returns The registry, the same one while both stand.
   */
  read(
    provider: AnyDataViewsProvider,
    fields: readonly string[],
  ): RowScopes<object> {
    const key = fields.join("\u0000");
    if (this.held?.provider !== provider || this.held.key !== key) {
      this.held = {
        provider,
        key,
        scopes: createRowScopes<object>({
          result: provider.store.result.state,
          selection: provider.store.selection.state,
          fields,
        }),
      };
    }
    return this.held.scopes;
  }

  hostConnected(): void {
    this.connected = true;
  }

  /** After a drawing: the first one over a server's page reads, and no more. */
  hostUpdated(): void {
    const scopes = this.connected ? this.held?.scopes : undefined;
    if (isServer || scopes === this.observed) {
      return;
    }
    this.release();
    this.observed = scopes;
    if (scopes !== undefined) {
      this.releases = [
        scopes.observe(),
        scopes.ids.subscribe(() => this.host.requestUpdate()),
      ];
    }
  }

  hostDisconnected(): void {
    this.connected = false;
    this.release();
  }

  private release(): void {
    for (const stop of this.releases) {
      stop();
    }
    this.releases = [];
    this.observed = undefined;
  }
}
