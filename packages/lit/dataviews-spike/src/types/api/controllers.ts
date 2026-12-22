import type {
  Collection,
  ReadonlyChannel,
  ResetConfig,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  ReactiveController,
  ReactiveControllerHost,
  ReactiveElement,
} from "lit";
import type { DataViewsStore } from "./coreMissing.js";
import type {
  DataViewsScope,
  DeclaredColumns,
  Observed,
  TypedColumn,
} from "./types.js";

/**
 * The enclosing root's scope, for an application's own element. The
 * collection types it, and is compared by reference when it is read.
 *
 * The nearest root answers: a `ds-data-views`, or a table given a provider of
 * its own, for what its cells draw. An element defined before the root asks
 * again once `ds-data-views` is defined, so the order of imports is free. An
 * element moved within one root is not updated.
 */
export declare class DataViewsController<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> implements ReactiveController
{
  constructor(host: ReactiveElement, collection: Collection<TFields, TRow>);
  /**
   * Undefined until the root has a provider; the host updates when it does.
   * Return `scope !== undefined` from `shouldUpdate`, so that a server's
   * markup is not hydrated before.
   *
   * Outside every root it stays undefined in the browser, with one
   * `console.error`.
   *
   * @throws Inside a root over another collection; on the server, outside one.
   */
  get scope(): DataViewsScope<TFields, TRow> | undefined;
  hostConnected(): void;
  hostDisconnected(): void;
}

/**
 * Updates its host when what it selects from a channel changes.
 *
 * - `readChannel` is first called before the host's first update, never as it
 *   connects, so controllers may be declared in any order.
 * - `select` runs again before each update of the host, and the next change is
 *   compared with that result, so it may read the host's own properties.
 * - An element put back in the page is updated if its value moved meanwhile.
 *
 * It subscribes to the channel and starts nothing: a renderer outside every
 * root calls `provider.observe()` when it connects, and its answer when it
 * leaves.
 */
export declare class DataViewsValueController<T, TSelected = T>
  implements ReactiveController
{
  constructor(
    host: ReactiveControllerHost,
    /** Read on every update, so a replaced provider is followed. */
    readChannel: () => ReadonlyChannel<T> | undefined,
    options?: {
      readonly select?: (value: T) => TSelected;
      readonly isEqual?: (previous: TSelected, next: TSelected) => boolean;
    },
  );
  /** Undefined only while `readChannel` returns no channel. */
  get value(): TSelected | undefined;
  hostConnected(): void;
  hostUpdate(): void;
  hostDisconnected(): void;
}

/**
 * Whether a reset would change anything, the reset, and where it leads. A
 * reset control is a recipe over it: a link with `href`, else a button.
 */
export declare class DataViewsResetController implements ReactiveController {
  constructor(
    host: ReactiveControllerHost,
    /** Read on every update, as a value controller's channel. */
    readStore: () =>
      | Pick<
          DataViewsStore,
          "query" | "preferences" | "reset" | "listChanges" | "spellResetHref"
        >
      | undefined,
    /**
     * Reads what returns, and to which query, on every update, so a target may
     * follow a property. Left out, or answering undefined, everything returns.
     */
    readConfig?: () => ResetConfig | undefined,
  );
  /** False while `readStore` returns no store. */
  get resettable(): boolean;
  /** Null without an adapter that spells addresses. */
  get href(): string | null;
  /** False when nothing changed. */
  readonly reset: () => boolean;
  hostConnected(): void;
  hostUpdate(): void;
  hostDisconnected(): void;
}

/**
 * Binds one place in a template to a channel: a change writes that place and
 * updates no element. It is how a cell draws its row's `selected`.
 */
export declare function observe<T, TSelected = T>(
  channel: ReadonlyChannel<T>,
  select?: (value: T) => TSelected,
): Observed;

/** Columns typed by their collection, checked again when it is called. */
export declare function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(options: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: readonly TypedColumn<TFields, TRow>[];
}): DeclaredColumns<TRow>;
