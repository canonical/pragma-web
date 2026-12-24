import { describe, expect, it } from "vitest";
import {
  createMachineProvider,
  createStandInViewStore,
  type Machine,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { readPagination } from "../display/index.js";
import { resolveLabels } from "../labels/index.js";
import { resolveMessages } from "../messages/index.js";
import { createQueryBar } from "../queryBar/index.js";
import { assertColumnsOver, declareColumns } from "../table/index.js";
import { createViewControls } from "../viewControls/index.js";
import narrowProvider from "./narrowProvider.js";
import type { AnyDataViewsProvider, DataViewsProvider } from "./types.js";

const images = createCollection({
  identify: readId,
  fields: [{ field: "name", kind: "text" }],
});

describe("narrowProvider", () => {
  it("hands back the provider, typed over the collection it was built over", () => {
    const { provider, collection } = createMachineProvider();
    const held: AnyDataViewsProvider = provider;
    const narrowed = narrowProvider(held, collection, "Table");
    const found: Machine | undefined = narrowed.store.result.state
      .get()
      .rows.findRecord("m0");
    expect(narrowed).toBe(provider);
    expect(found).toBeUndefined();
  });

  it("throws for another collection, naming the part", () => {
    const held: AnyDataViewsProvider = createMachineProvider().provider;
    expect(() => narrowProvider(held, images, "useDataViews")).toThrow(
      "useDataViews was given a collection other than the one its provider was built over",
    );
  });

  it("throws for a provider the factory did not build", () => {
    const { provider, collection } = createMachineProvider();
    expect(() => narrowProvider({ ...provider }, collection, "Table")).toThrow(
      "Table requires a provider created by createDataViewsProvider",
    );
  });

  it("is the only step a binding needs between holding any provider and its parts", () => {
    const { provider, collection } = createMachineProvider({
      views: createStandInViewStore(),
    });
    const held: AnyDataViewsProvider = provider;
    const context = {
      provider: held,
      messages: resolveMessages({}),
      names: resolveLabels(held.collection, {}),
      announcer: { announce: (): void => {} },
    };
    const columns = declareColumns(collection, [{ field: "name" }]);
    expect(createQueryBar(context).state.get().clauses).toEqual([]);
    expect(createViewControls(context).state.get().idle).toBe(true);
    expect(readPagination(context).page).toBe(1);
    expect(() =>
      assertColumnsOver(columns, held.collection, "Table"),
    ).not.toThrow();
    // @ts-expect-error a provider of any records is no provider of machines
    const typed: DataViewsProvider<typeof collection.schema.fields, Machine> =
      held;
    expect(typed).toBe(provider);
  });
});
