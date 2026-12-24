import {
  createRowScopes,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
} from "@canonical/dataviews-core/testing";
import { describe, expect, it, onTestFinished } from "vitest";
import { drawPage } from "../../../../../testing/index.js";
import renderRecordItem from "./renderRecordItem.js";

/** The item of one machine, over a provider's store. */
const drawItem = (selectable: boolean) => {
  const { store } = createMachineProvider({
    rows: [buildMachine("m-1", "alpha")],
  }).provider;
  const scopes = createRowScopes({
    result: store.result.state,
    selection: store.selection.state,
    fields: [],
  });
  // A row's channels follow the store only while its scopes are observed.
  onTestFinished(scopes.observe());
  const item = drawPage(
    renderRecordItem({
      channels: scopes.readRow("m-1"),
      selection: store.selection,
      nameRecord: ({ name }: { readonly name: string }) => name,
      selectable,
      messages: resolveMessages(),
    }),
  );
  return { item, store };
};

describe("renderRecordItem", () => {
  it("names the record in a list item, with no checkbox unless it is selectable", () => {
    const { item } = drawItem(false);

    expect(item.querySelector("li")?.textContent).toBe("alpha");
    expect(item.querySelector("input")).toBeNull();
  });

  it("toggles the record with a checkbox named after it", () => {
    const { item, store } = drawItem(true);
    const checkbox = item.querySelector("input");
    expect(checkbox?.getAttribute("aria-label")).toBe("Select alpha");
    expect(checkbox?.checked).toBe(false);

    checkbox?.click();
    expect([...store.selection.state.get().ids]).toEqual(["m-1"]);
    expect(checkbox?.checked).toBe(true);

    checkbox?.click();
    expect([...store.selection.state.get().ids]).toEqual([]);
    expect(checkbox?.checked).toBe(false);
  });
});
