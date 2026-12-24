import type {
  DataViewsStore,
  ReadonlyChannel,
  ResetConfig,
} from "@canonical/dataviews-core";
import { watchDestinations } from "@canonical/dataviews-core/bindings";
import type { ReactiveController, ReactiveControllerHost } from "lit";
import DataViewsValueController from "./DataViewsValueController.js";

/** What a host draws of a reset, spelled so that two readings compare. */
type Reading = string;

/**
 * Whether a reset would change anything, where it leads, and the reset. The
 * control over it is the application's: a link with `href`, else a button.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsResetController implements ReactiveController {
  private readonly readStore: () => DataViewsStore<object> | undefined;
  private readonly readConfig: () => ResetConfig | undefined;
  private readonly following: DataViewsValueController<Reading>;
  private watched:
    | {
        readonly store: DataViewsStore<object>;
        readonly channel: ReadonlyChannel<Reading>;
      }
    | undefined;

  /**
   * @param host - The element updated.
   * @param readStore - Reads the store, on every update: the whole store, as
   * the scope or a provider gives it. The reset follows addresses through the
   * store itself. A part of one is refused where it is written. A copy of one,
   * such as a spread makes, is not: it compiles, and throws when it runs.
   * @param readConfig - Reads what to reset, and where to land, on every
   * update; everything, to where the provider started, when left out or
   * undefined.
   */
  constructor(
    host: ReactiveControllerHost,
    readStore: () => DataViewsStore<object> | undefined,
    readConfig: () => ResetConfig | undefined = () => undefined,
  ) {
    this.readStore = readStore;
    this.readConfig = readConfig;
    // The value controller is told of the host's life by this one, so the
    // host knows one controller, and is updated only when the reading moves.
    this.following = new DataViewsValueController(
      {
        addController: () => undefined,
        removeController: () => undefined,
        requestUpdate: () => host.requestUpdate(),
        updateComplete: host.updateComplete,
      },
      () => this.readChannel(),
    );
    host.addController(this);
  }

  /** False while `readStore` returns no store. */
  get resettable(): boolean {
    const store = this.readStore();
    return (
      store !== undefined && store.listChanges(this.readConfig()).length > 0
    );
  }

  /** Where the reset lands as a link; null where addresses cannot be spelled. */
  get href(): string | null {
    return this.readStore()?.spellResetHref(this.readConfig()) ?? null;
  }

  /** Resets, and says whether anything changed. */
  readonly reset = (): boolean =>
    this.readStore()?.reset(this.readConfig()) ?? false;

  hostConnected(): void {
    this.following.hostConnected();
  }

  hostUpdate(): void {
    this.following.hostUpdate();
  }

  hostDisconnected(): void {
    this.following.hostDisconnected();
  }

  /**
   * One reading over the query and the preferences, which hold everything a
   * reset reads, and over the adapter's other parameters, which move the
   * href while the query stands.
   */
  private readChannel(): ReadonlyChannel<Reading> | undefined {
    const store = this.readStore();
    if (store === undefined) {
      this.watched = undefined;
      return undefined;
    }
    if (this.watched?.store !== store) {
      const sources = [
        store.query.state,
        store.preferences.state,
        watchDestinations(store),
      ];
      this.watched = {
        store,
        channel: {
          get: () => JSON.stringify([this.resettable, this.href]),
          subscribe: (listener) => {
            const leave = sources.map((source) => source.subscribe(listener));
            return () => {
              for (const stop of leave) {
                stop();
              }
            };
          },
        },
      };
    }
    return this.watched.channel;
  }
}
