import {
  machineCollection,
  workloadCollection,
} from "@canonical/dataviews-core/testing";
import { html, LitElement } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider, drawPage } from "../../../testing/index.js";
import "../elements/DataViews/index.js";
import DataViewsController from "./DataViewsController.js";

class OverMachines extends LitElement {
  readonly dataViews = new DataViewsController(this, machineCollection);
}
customElements.define("test-over-machines", OverMachines);

class OverWorkloads extends LitElement {
  readonly dataViews = new DataViewsController(this, workloadCollection);
}
customElements.define("test-over-workloads", OverWorkloads);

describe("DataViewsController", () => {
  it("gives the root's scope, typed by its collection, the same one while the root stands", () => {
    const provider = createStoryProvider();
    const page = drawPage(
      html`<ds-data-views .provider=${provider}
        ><test-over-machines></test-over-machines
      ></ds-data-views>`,
    );
    const element = page.querySelector<OverMachines>("test-over-machines");

    const scope = element?.dataViews.scope;

    expect(scope?.store).toBe(provider.store);
    expect(scope?.collection).toBe(machineCollection);
    expect(scope?.filters.name.contains).toBeDefined();
    expect(element?.dataViews.scope).toBe(scope);
  });

  it("is undefined until the root has a provider", () => {
    const page = drawPage(
      html`<ds-data-views><test-over-machines></test-over-machines></ds-data-views>`,
    );

    expect(
      page.querySelector<OverMachines>("test-over-machines")?.dataViews.scope,
    ).toBeUndefined();
  });

  it("throws inside a root over another collection", () => {
    const page = drawPage(
      html`<ds-data-views .provider=${createStoryProvider()}
        ><test-over-workloads></test-over-workloads
      ></ds-data-views>`,
    );
    const element = page.querySelector<OverWorkloads>("test-over-workloads");

    expect(() => element?.dataViews.scope).toThrow(
      "<test-over-workloads> was given a collection other than the one its provider was built over",
    );
  });
});
