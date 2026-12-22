import type {
  Collection,
  DataViewsProvider,
  FilterHandles,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { ContextConsumer } from "@lit/context";
import type { ReactiveController, ReactiveElement } from "lit";
import rootContext, {
  type AnyProvider,
  type RootScope,
} from "./rootContext.js";

/**
 * The enclosing root's scope, for a part. `ContextConsumer` alone keeps the
 * last value after its element leaves the root, and says nothing when no
 * root answers; this forgets the one and reports the other.
 */
export default class RootConsumer implements ReactiveController {
  private answered = false;
  private scope: RootScope | undefined;

  constructor(private readonly host: ReactiveElement) {
    // First, so a disconnection is heard before the consumer asks again.
    host.addController(this);
    new ContextConsumer(host, {
      context: rootContext,
      subscribe: true,
      callback: (scope) => {
        this.answered = true;
        this.scope = scope;
      },
    });
  }

  get value(): RootScope | undefined {
    return this.scope;
  }

  /** @throws When the element is connected and no root around it answered. */
  assertAnswered(): void {
    if (!this.answered) {
      throw new Error(
        `<${this.host.localName}> must be used inside a <ds-data-views> root, or be given a provider`,
      );
    }
  }

  hostDisconnected(): void {
    this.answered = false;
    this.scope = undefined;
  }
}

/** A root's scope as one collection types it. */
export type CollectionScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> = {
  readonly provider: DataViewsProvider<TFields, TRow>;
  readonly filters: FilterHandles<TFields>;
};

/**
 * React's `useDataViews(collection)` for an application's own element: the
 * collection is the type and the witness, compared by reference.
 */
export class DataViewsController<
  const TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> {
  private readonly root: RootConsumer;

  constructor(
    private readonly host: ReactiveElement,
    private readonly collection: Collection<TFields, TRow>,
  ) {
    this.root = new RootConsumer(host);
  }

  /** @throws Outside a root, or inside one over another collection. */
  get scope(): CollectionScope<TFields, TRow> | undefined {
    this.root.assertAnswered();
    const { value } = this.root;
    if (value === undefined) {
      return undefined;
    }
    if (value.provider.collection !== this.collection) {
      throw new Error(
        `<${this.host.localName}> was given a collection that is not the one the enclosing <ds-data-views>'s provider was built over`,
      );
    }
    return {
      // Checked above: the provider is over this very collection.
      provider: value.provider as AnyProvider as DataViewsProvider<
        TFields,
        TRow
      >,
      filters: value.inputs.handles as FilterHandles<TFields>,
    };
  }
}
