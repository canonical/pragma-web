import type {
  Collection,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ReactiveController, ReactiveElement } from "lit";
import type { DataViewsScope } from "./types.js";

/**
 * The enclosing root's scope, for an application's own element. The root holds
 * a provider over any collection; the collection given here is the witness
 * that types it, compared by identity by the core each time the scope is read.
 *
 * The nearest root answers: a `ds-data-views`, or a table given a provider of
 * its own, for what its cells draw. An element defined before the root asks
 * again once `ds-data-views` is defined, so the order of imports is free. An
 * element moved within one root is not updated.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare class DataViewsController<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> implements ReactiveController
{
  /**
   * @param host - The element that reads the scope, updated when it arrives.
   * @param collection - The very collection the root's provider was built over.
   */
  constructor(host: ReactiveElement, collection: Collection<TFields, TRow>);
  /**
   * Undefined until the root has a provider. Return `scope !== undefined` from
   * `shouldUpdate`, so that a server's markup is not hydrated before.
   *
   * Outside every root it stays undefined in the browser, with one
   * `console.error`: no compiler sees where an element is placed.
   *
   * @throws Inside a root whose provider was built over another collection; on
   * the server, outside every root.
   */
  get scope(): DataViewsScope<TFields, TRow> | undefined;
  hostConnected(): void;
  hostDisconnected(): void;
}

export default DataViewsController;
