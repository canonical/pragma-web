import type {
  Collection,
  DataViewsProvider,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { FilterHandles } from "@canonical/dataviews-core/bindings";
import { ContextEvent } from "@lit/context";
import { isServer, type ReactiveController, type ReactiveElement } from "lit";
import rootContext, {
  type AnyProvider,
  type RootScope,
} from "./rootContext.js";

const ROOT = "ds-data-views";

/** After the page's own scripts, which may still hand over a provider. */
const pageLoaded = (): Promise<unknown> =>
  document.readyState === "complete"
    ? Promise.resolve()
    : new Promise((done) => {
        addEventListener("load", done, { once: true });
      });

/**
 * The scope of the nearest root. It differs from `ContextConsumer` in five
 * ways: it asks again once the root is defined, so the order of definitions
 * does not matter; it asks on the server, where nothing is connected; an
 * element moved inside one root is not drawn again; one moved out of every
 * root forgets the scope; and a missing root is reported.
 */
export default class RootConsumer implements ReactiveController {
  private answered = false;
  private reported = false;
  private scope: RootScope | undefined;
  private unsubscribe: (() => void) | undefined;

  constructor(
    private readonly host: ReactiveElement,
    /** Whether the host does without a root now: it has its own provider. */
    private readonly isProvided: () => boolean = () => false,
  ) {
    host.addController(this);
  }

  get value(): RootScope | undefined {
    if (isServer && !this.answered) {
      this.ask();
    }
    return this.scope;
  }

  /** @throws On the server, where a root that is missing stays missing. */
  assertAnswered(): void {
    if (isServer && this.value === undefined && !this.answered) {
      throw new Error(this.describe());
    }
  }

  hostConnected(): void {
    this.answered = false;
    this.ask();
    if (this.answered) {
      return;
    }
    if (this.scope !== undefined) {
      this.scope = undefined;
      this.host.requestUpdate();
    }
    void this.askAgain();
  }

  hostDisconnected(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private readonly receive = (
    scope: RootScope | undefined,
    unsubscribe?: () => void,
  ): void => {
    if (this.unsubscribe !== unsubscribe) {
      this.unsubscribe?.();
    }
    this.unsubscribe = unsubscribe;
    this.answered = true;
    if (scope !== this.scope) {
      this.scope = scope;
      if (!isServer) {
        this.host.requestUpdate();
      }
    }
  };

  private ask(): void {
    this.host.dispatchEvent(
      new ContextEvent(rootContext, this.host, this.receive, !isServer),
    );
  }

  /** An element defined before the root asked a parent not listening yet. */
  private async askAgain(): Promise<void> {
    await customElements.whenDefined(ROOT);
    if (this.host.isConnected && !this.answered) {
      this.ask();
    }
    await pageLoaded();
    // A task more: a page that imports the element late, then hands over its
    // provider, does the second after the element has connected.
    await new Promise((done) => setTimeout(done));
    if (
      this.host.isConnected &&
      !this.answered &&
      !this.reported &&
      !this.isProvided()
    ) {
      this.reported = true;
      console.error(this.describe());
    }
  }

  private describe(): string {
    return `<${this.host.localName}> has no provider: it is in no <${ROOT}> and was given none. It draws nothing until it has one.`;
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

  /**
   * Undefined until a root answers with a provider.
   *
   * @throws Inside a root over another collection; on the server, outside one.
   */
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
