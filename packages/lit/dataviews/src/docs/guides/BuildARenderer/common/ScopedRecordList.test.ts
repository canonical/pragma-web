import {
  buildMachine,
  createMachineProvider,
} from "@canonical/dataviews-core/testing";
import { html, render } from "lit";
import { property } from "lit/decorators.js";
import { describe, expect, it } from "vitest";
import { drawPage, settlePage } from "../../../../../testing/index.js";
import ScopedRecordList from "./ScopedRecordList.js";
import type { RecordListScope } from "./types.js";

/** A list whose scope the page hands it. */
class HandedList extends ScopedRecordList {
  @property({ attribute: false })
  handed: RecordListScope | undefined;

  protected override get scope(): RecordListScope | undefined {
    return this.handed;
  }
}
customElements.define("test-handed-list", HandedList);

const provide = (id: string, name: string) =>
  createMachineProvider({ rows: [buildMachine(id, name)] });

const renderList = (scope: RecordListScope | undefined) =>
  html`<test-handed-list
    label="Machines"
    selectable
    .handed=${scope}
    .nameRecord=${({ name }: { readonly name: string }) => name}
  ></test-handed-list>`;

const readNames = (page: HTMLElement): (string | null)[] =>
  [
    ...(page
      .querySelector("test-handed-list")
      ?.shadowRoot?.querySelectorAll("li") ?? []),
  ].map(({ textContent }) => textContent);

describe("ScopedRecordList", () => {
  it("draws nothing until it has a scope", async () => {
    const page = drawPage(renderList(undefined));
    await settlePage(page);
    expect(readNames(page)).toEqual([]);

    render(renderList(provide("m-1", "alpha").provider), page);
    await settlePage(page);
    expect(readNames(page)).toEqual(["alpha"]);
  });

  it("leaves observing the provider to who gives the scope", async () => {
    const { provider, source } = provide("m-1", "alpha");
    await settlePage(drawPage(renderList(provider)));

    expect(source.calls).toHaveLength(0);
  });

  it("reads and selects in another store once its scope is another", async () => {
    const first = provide("m-1", "alpha").provider;
    const second = provide("m-2", "beta").provider;
    const page = drawPage(renderList(first));
    await settlePage(page);

    render(renderList(second), page);
    await settlePage(page);
    expect(readNames(page)).toEqual(["beta"]);

    page
      .querySelector("test-handed-list")
      ?.shadowRoot?.querySelector("input")
      ?.click();
    expect([...second.store.selection.state.get().ids]).toEqual(["m-2"]);
    expect([...first.store.selection.state.get().ids]).toEqual([]);
  });
});
