import type {
  DataViewsLabels,
  DataViewsMessages,
  SourceDelivery,
} from "@canonical/dataviews-core";
import {
  buildMachine,
  buildPage,
  createMachineProvider,
  type Machine,
} from "@canonical/dataviews-core/testing";
import { html, render } from "lit";
import { describe, expect, it } from "vitest";
import {
  drawPage,
  flushUpdates,
  settlePage,
} from "../../../../../testing/index.js";
import "./StatusList.js";

const failure: SourceDelivery<Machine> = {
  status: "failed",
  failure: { reason: "offline", cause: null, transient: null },
};

const arrival: SourceDelivery<Machine> = {
  status: "succeeded",
  page: buildPage([buildMachine("m-1", "alpha")]),
};

/** A list over a source the test answers by hand, and what the list shows. */
const drawList = async ({
  messages,
  labels,
}: {
  readonly messages?: Partial<DataViewsMessages>;
  readonly labels?: DataViewsLabels;
} = {}) => {
  const { provider, source } = createMachineProvider();
  const renderList = (given: typeof provider | undefined) =>
    html`<docs-status-list
      label="Machines"
      .provider=${given}
      .nameRecord=${({ name }: Machine) => name}
      .messages=${messages}
      .labels=${labels}
    ></docs-status-list>`;
  const page = drawPage(renderList(provider));
  await settlePage(page);
  const region = page
    .querySelector("docs-status-list")
    ?.shadowRoot?.querySelector('section[aria-label="Machines"]');
  if (region == null) throw new Error("expected the list's region");
  return {
    provider,
    source,
    root: region.getRootNode() as ShadowRoot,
    give: async (given: typeof provider | undefined) => {
      render(renderList(given), page);
      await settlePage(page);
    },
    deliver: (delivery: SourceDelivery<Machine>) => {
      source.readLatest().deliver(delivery);
      flushUpdates(page);
    },
    readBusy: () => region.getAttribute("aria-busy"),
    readLine: () => region.querySelector("[data-status]")?.textContent,
    readNames: () =>
      [...region.querySelectorAll("li")].map(({ textContent }) => textContent),
  };
};

describe("docs-status-list", () => {
  it("is busy and says it is loading until the first page arrives", async () => {
    const list = await drawList();
    expect(list.readBusy()).toBe("true");
    expect(list.readLine()).toBe("Loading…");

    list.deliver(arrival);

    expect(list.readBusy()).toBe("false");
    expect(list.readNames()).toEqual(["alpha"]);
    expect(list.readLine()).toBeUndefined();
  });

  it("says its status in the application's words", async () => {
    const list = await drawList({ messages: { statusPending: "Chargement…" } });

    expect(list.readLine()).toBe("Chargement…");
  });

  it("says a failure in place of the rows, naming the records by the labels' noun", async () => {
    const list = await drawList({
      labels: { noun: { singular: "machine", plural: "machines" } },
    });

    list.deliver(failure);

    expect(list.readLine()).toBe(
      "These machines could not be loaded: offline.",
    );
    expect(list.readNames()).toEqual([]);
  });

  it("keeps the rows under a failed refresh", async () => {
    const list = await drawList();
    list.deliver(arrival);

    list.provider.refresh();
    list.deliver(failure);

    expect(list.readLine()).toBe(
      "These items could not be refreshed: offline.",
    );
    expect(list.readNames()).toEqual(["alpha"]);
  });

  it("leaves a provider taken away, with its rows, and follows it once it is back", async () => {
    const list = await drawList();
    list.deliver(arrival);

    await list.give(undefined);
    expect(list.source.readLatest().releases).toBe(1);
    expect(list.root.querySelector("section")).toBeNull();

    await list.give(list.provider);
    expect(list.source.calls).toHaveLength(2);
    list.deliver(arrival);
    expect(list.root.querySelector("li")?.textContent).toBe("alpha");
  });
});
