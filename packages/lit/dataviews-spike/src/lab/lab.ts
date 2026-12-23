/** Elements the context questions are asked with. Not part of the binding. */
import {
  type Collection,
  createArraySource,
  createCollection,
  createDataViewsProvider,
  type ReadonlyChannel,
  type Source,
} from "@canonical/dataviews-core";
import { ContextConsumer } from "@lit/context";
import { html, LitElement, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";
import RootConsumer, {
  DataViewsController,
} from "../lib/context/RootConsumer.js";
import rootContext, { type AnyProvider } from "../lib/context/rootContext.js";
import DataViewsValueController from "../lib/controllers/DataViewsValueController.js";
import observe from "../lib/directives/observe.js";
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
    return html`<p>${this.source?.store.result.state.get().rows.ids.join(",")}</p>`;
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
    scope?.provider.store.query.setSort([{ field: "kind", direction: "asc" }]);
    // @ts-expect-error -- a choices field has no such operator
    void scope?.filters.kind.contains;
    const id: string | undefined =
      scope?.provider.store.result.state.get().rows.entries[0]?.record.id;
    void id;
  };

  override render() {
    return html`<p>${this.items.scope?.provider.store.result.state.get().rows.entries[0]?.record.kind}</p>`;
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

/** Draws by a consumer and does not wait: what the gate prevents. */
@customElement("lab-ungated")
export class LabUngated extends LitElement {
  private readonly root = new RootConsumer(this);

  override render() {
    const { value } = this.root;
    const waiting = this.hasAttribute("placeholder")
      ? html`<em>Loading</em>`
      : nothing;
    return value === undefined
      ? waiting
      : html`<p>${value.provider.store.result.state.get().rows.ids.join(",")}</p>`;
  }
}

/** Many rows on one page, for the measurement. */
export const createMany = (count: number): AnyProvider => {
  const provider = createDataViewsProvider({
    collection: items,
    source: createArraySource({
      collection: items,
      rows: Array.from({ length: count }, (_, at) => ({
        id: `r${String(at).padStart(5, "0")}`,
        kind: at % 2 === 0 ? "a" : "b",
      })),
    }),
  });
  provider.store.query.navigateWindow({ size: count });
  provider.refresh();
  return provider;
};

/** Reads a channel by a property, declared above the member that holds it. */
@customElement("lab-value")
export class LabValue extends LitElement {
  @property({ type: Number }) row = 0;
  provider?: AnyProvider;
  reads: string[] = [];

  private readonly picked = new DataViewsValueController(
    this,
    () => {
      this.reads.push(this.hasUpdated ? "later" : "first");
      return this.holder.read();
    },
    {
      select: ({ rows }: { readonly rows: { readonly ids: readonly string[] } }) => rows.ids[this.row],
    },
  );
  private readonly holder = {
    read: ():
      | ReadonlyChannel<{ readonly rows: { readonly ids: readonly string[] } }>
      | undefined => this.provider?.store.result.state,
  };
  renders = 0;

  override render() {
    this.renders += 1;
    return html`${this.picked.value}`;
  }
}

/** A cell's mark: an element that is handed its row's channel. */
@customElement("lab-mark")
export class LabMark extends LitElement {
  static renders = 0;
  @property({ attribute: false }) selected?: ReadonlyChannel<boolean>;
  private readonly held = new DataViewsValueController(
    this,
    () => this.selected,
  );
  override render() {
    LabMark.renders += 1;
    return html`${this.held.value ? "yes" : "no"}`;
  }
}

/** The first round's mark: it reads the root's whole selection. */
@customElement("lab-old-mark")
export class LabOldMark extends LitElement {
  @property({ attribute: false }) rowId = "";
  private readonly root = new DataViewsController(this, items);
  private readonly held = new DataViewsValueController(
    this,
    () => this.root.scope?.provider.store.selection.state,
    { select: ({ ids }) => ids.has(this.rowId) },
  );
  override render() {
    return html`${this.held.value ? "yes" : "no"}`;
  }
}

type Mark = {
  readonly rowId: string;
  readonly selected: ReadonlyChannel<boolean>;
};
const marks = {
  none: () => "no",
  observe: ({ selected }: Mark) =>
    html`<b>${observe(selected, (is) => (is ? "yes" : "no"))}</b>`,
  element: ({ selected }: Mark) =>
    html`<lab-mark .selected=${selected}></lab-mark>`,
  old: ({ rowId }: Mark) => html`<lab-old-mark .rowId=${rowId}></lab-old-mark>`,
};
export const markColumns = (mark: keyof typeof marks) => [
  { field: "id", header: "Id", sortable: true },
  { field: "kind", header: "Kind", cell: marks[mark] },
];
