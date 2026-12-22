import type {
  Collection,
  ReadonlyChannel,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ReactiveController, ReactiveControllerHost } from "lit";
import type { ReactiveElement } from "lit";
import type { DirectiveResult } from "lit/directive.js";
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
 * Binds one place in a template to a channel: a change writes that place and
 * updates no element. For values inside a repeated row.
 */
export declare function observe<T, TSelected = T>(
  channel: ReadonlyChannel<T>,
  select?: (value: T) => TSelected,
): DirectiveResult;

/** Columns typed by their collection, checked again when it is called. */
export declare function createColumns<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(options: {
  readonly collection: Collection<TFields, TRow>;
  readonly columns: readonly TypedColumn<TFields, TRow>[];
}): DeclaredColumns<TRow>;
