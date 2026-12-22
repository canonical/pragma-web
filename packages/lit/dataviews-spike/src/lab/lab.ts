/** Elements the context questions are asked with. Not part of the binding. */
import {
  type Collection,
  createArraySource,
  createCollection,
  createDataViewsProvider,
  type Source,
} from "@canonical/dataviews-core";
import { ContextConsumer } from "@lit/context";
import { html, LitElement, nothing } from "lit";
import { customElement } from "lit/decorators.js";
import rootContext, { type AnyProvider } from "../lib/context/rootContext.js";
import { DataViewsController } from "../lib/context/RootConsumer.js";
import ProviderElement from "../lib/ProviderElement.js";

type Item = { readonly id: string; readonly kind: string };

const declare = (): Collection<
  readonly [
    { readonly field: "id"; readonly kind: "text" },
    {
      readonly field: "kind";
      readonly kind: "choices";
      readonly options: readonly ["a", "b"];
    },
  ],
  Item
> =>
  createCollection({
    identify: (item: Item) => item.id,
    fields: [
      { field: "id", kind: "text" },
      { field: "kind", kind: "choices", options: ["a", "b"] },
    ],
  });

export const items = declare();
/** The same fields, another collection: the type cannot tell them apart. */
export const otherItems = declare();

export const createItems = (
  prefix: string,
  collection = items,
  execute?: Source<Item>["execute"],
): AnyProvider => {
  const source: Source<Item> = createArraySource({
    collection,
    rows: ["1", "2", "3"].map((at) => ({ id: `${prefix}${at}`, kind: "a" })),
  });
  const provider = createDataViewsProvider({
    collection,
    source: execute === undefined ? source : { ...source, execute },
  });
  provider.refresh();
  return provider;
};

/** The smallest part: says which provider it reads, and counts. */
@customElement("lab-part")
export class LabPart extends ProviderElement {
  renders = 0;
  contextCalls = 0;

  constructor() {
    super();
    new ContextConsumer(this, {
      context: rootContext,
      subscribe: true,
      callback: () => {
        this.contextCalls += 1;
      },
    });
  }

  override render() {
    this.renders += 1;
    return html`<p>${this.source?.rows.get().ids.join(",")}</p>`;
  }
}

/** An application's element holding a part in its own shadow root. */
@customElement("lab-wrapper")
export class LabWrapper extends LitElement {
  override render() {
    return html`<section><lab-part></lab-part></section>`;
  }
}

/** An application's element typed by a collection, as a React hook is. */
@customElement("lab-typed")
export class LabTyped extends LitElement {
  private readonly items = new DataViewsController(this, items);

  /** Never called: what the compiler accepts and refuses. */
  protected readonly rejectsWrongFields = (): void => {
    const scope = this.items.scope;
    scope?.provider.setSort([{ field: "kind", direction: "asc" }]);
    // @ts-expect-error -- the collection has no such field
    scope?.provider.setSort([{ field: "nope", direction: "asc" }]);
    // @ts-expect-error -- a choices field has no such operator
    void scope?.filters.kind.contains;
    const id: string | undefined =
      scope?.provider.rows.get().entries[0]?.record.id;
    void id;
  };

  override render() {
    return html`<p>${this.items.scope?.provider.rows.get().entries[0]?.record.kind}</p>`;
  }
}

/** @lit/context's own consumer, with nothing added. */
@customElement("lab-plain")
export class LabPlain extends LitElement {
  readonly root = new ContextConsumer(this, {
    context: rootContext,
    subscribe: true,
  });
}

/** The root's class, for a test to define under a tag of its own, late. */
export { default as LabRoot } from "../lib/DataViews/DataViews.js";

/** Draws by a plain consumer and does not wait: what the gate prevents. */
@customElement("lab-ungated")
export class LabUngated extends LitElement {
  private readonly root = new ContextConsumer(this, {
    context: rootContext,
    subscribe: true,
  });

  override render() {
    const { value } = this.root;
    const waiting = this.hasAttribute("placeholder")
      ? html`<em>Loading</em>`
      : nothing;
    return value === undefined
      ? waiting
      : html`<p>${value.provider.rows.get().ids.join(",")}</p>`;
  }
}
