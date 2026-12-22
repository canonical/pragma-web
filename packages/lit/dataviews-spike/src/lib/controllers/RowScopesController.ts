import {
  createRowScopes,
  type RowScopes,
} from "@canonical/dataviews-core/bindings";
import {
  isServer,
  type ReactiveController,
  type ReactiveControllerHost,
} from "lit";
import type { AnyProvider } from "../context/rootContext.js";

/** The row scopes of one table, minted again for another provider or columns. */
export default class RowScopesController implements ReactiveController {
  private provider: AnyProvider | undefined;
  private fieldKey = "";
  private scopes: RowScopes | undefined;
  private releases: (() => void)[] = [];
  private connected = false;

  constructor(
    private readonly host: ReactiveControllerHost,
    /** Also redraw the host for each selection: the option measured. */
    private readonly redrawsOnSelection: () => boolean,
  ) {
    host.addController(this);
  }

  read(provider: AnyProvider, fields: readonly string[]): RowScopes {
    const key = fields.join("\u0000");
    if (
      this.scopes === undefined ||
      provider !== this.provider ||
      key !== this.fieldKey
    ) {
      this.detach();
      this.provider = provider;
      this.fieldKey = key;
      this.scopes = createRowScopes({
        rows: provider.rows,
        selection: provider.selection,
        fields,
      });
      if (this.connected) {
        this.attach();
      }
    }
    return this.scopes;
  }

  hostConnected(): void {
    if (isServer) {
      return;
    }
    this.connected = true;
    this.attach();
  }

  hostDisconnected(): void {
    this.connected = false;
    this.detach();
  }

  private attach(): void {
    const { scopes, provider } = this;
    if (scopes === undefined || provider === undefined) {
      return;
    }
    this.releases = [
      scopes.observe(),
      scopes.ids.subscribe(() => this.host.requestUpdate()),
      provider.selection.state.subscribe(() => {
        if (this.redrawsOnSelection()) {
          this.host.requestUpdate();
        }
      }),
    ];
  }

  private detach(): void {
    for (const release of this.releases) {
      release();
    }
    this.releases = [];
  }
}
