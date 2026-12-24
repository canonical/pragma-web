import type {
  Collection,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import {
  type FilterHandles,
  narrowProvider,
} from "@canonical/dataviews-core/bindings";
import type { ReactiveController, ReactiveElement } from "lit";
import RootController from "../common/context/RootController.js";
import type { RootValue } from "../common/context/types.js";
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
export default class DataViewsController<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> implements ReactiveController
{
  private readonly host: ReactiveElement;
  private readonly collection: Collection<TFields, TRow>;
  private readonly root: RootController;
  private narrowed:
    | {
        readonly value: RootValue;
        readonly scope: DataViewsScope<TFields, TRow>;
      }
    | undefined;

  /**
   * @param host - The element that reads the scope, updated when it arrives.
   * @param collection - The very collection the root's provider was built over.
   */
  constructor(host: ReactiveElement, collection: Collection<TFields, TRow>) {
    this.host = host;
    this.collection = collection;
    this.root = new RootController(host);
    host.addController(this);
  }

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
  get scope(): DataViewsScope<TFields, TRow> | undefined {
    this.root.assertAnswered();
    const { value } = this.root;
    if (value === undefined) {
      return undefined;
    }
    // Each time, by the core: the scope held is of the root's value, which is
    // another once the root has another provider.
    const provider = narrowProvider(
      value.provider,
      this.collection,
      `<${this.host.localName}>`,
    );
    if (this.narrowed?.value !== value) {
      this.narrowed = {
        value,
        scope: {
          collection: provider.collection,
          capabilities: provider.capabilities,
          store: provider.store,
          views: provider.views,
          refresh: provider.refresh,
          runAction: provider.runAction,
          // The records are this provider's, which the core has just said is
          // over this very collection: its handles are that collection's.
          filters: value.inputs.handles as unknown as FilterHandles<TFields>,
        },
      };
    }
    return this.narrowed.scope;
  }

  hostConnected(): void {}

  hostDisconnected(): void {}
}
