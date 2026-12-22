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
import type { DataViewsStore } from "./core.js";
import type { DataViewsScope, DeclaredColumns, TypedColumn } from "./types.js";

/**
 * The enclosing root's scope, for an application's own element. The
 * collection types it, and is compared by reference when it is read.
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
   * @throws Outside a root, or inside one over another collection.
   */
  get scope(): DataViewsScope<TFields, TRow> | undefined;
  hostConnected(): void;
  hostDisconnected(): void;
}

/** Updates its host when what it selects from a channel changes. */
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
    /** What returns, and to which query; left out, everything. */
    config?: ResetConfig,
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

/** Columns typed by their collection, checked again when it is called. */
export declare function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(options: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: readonly TypedColumn<TFields, TRow>[];
}): DeclaredColumns<TRow>;
