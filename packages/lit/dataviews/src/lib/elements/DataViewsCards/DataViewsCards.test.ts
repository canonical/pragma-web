import {
  createEmptySource,
  createPendingSource,
  type Machine,
  machineCollection,
  workloadCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  expectNoAxeViolations,
  flushUpdates,
} from "../../../../testing/index.js";
import { createColumns } from "../../columns/index.js";
import "../DataViews/index.js";
import "../DataViewsTable/index.js";
import "./index.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", rowHeader: true },
    {
      field: "status",
      cell: ({ value }) => html`<b>${value.toUpperCase()}</b>`,
    },
    { field: "cores" },
  ],
});

const fivePerPage = () => createStoryProvider({ query: "page=1&size=5" });

/** The cards over a provider of their own. */
const draw = ({
  provider = fivePerPage(),
  list = columns,
  title = "name",
  label = "Machines",
  getRowLabel = undefined as ((machine: Machine) => string) | undefined,
} = {}) => {
  const page = drawPage(
    html`<ds-data-views-cards
      label=${label}
      title-column=${title}
      selectable
      .provider=${provider}
      .columns=${list}
      .getRowLabel=${getRowLabel}
    ></ds-data-views-cards>`,
  );
  const root = page.querySelector("ds-data-views-cards")?.shadowRoot;
  if (root == null) throw new Error("expected the cards");
  return { page, root, provider };
};

describe("ds-data-views-cards", () => {
  it("draws a named list of one card for each record of the page", () => {
    const { root } = draw();
    const section = root.querySelector("section.ds.data-cards");
    const cards = [...root.querySelectorAll('[role="list"] > .data-card')];

    expect(section?.getAttribute("aria-label")).toBe("Machines");
    expect(section?.getAttribute("aria-busy")).toBe("false");
    expect(cards).toHaveLength(5);
    expect(
      cards.every((card) => card.getAttribute("role") === "listitem"),
    ).toBe(true);
  });

  it("heads a card with its title, which names it, and lists the other columns beneath", () => {
    const { root } = draw();
    const card = root.querySelector(".data-card");
    const title = root.getElementById(
      card?.getAttribute("aria-labelledby") ?? "",
    );

    expect(title?.textContent).toBe("alder.example.com");
    expect(
      [...(card?.querySelectorAll("dt") ?? [])].map((term) => term.textContent),
    ).toEqual(["Status", "Cores"]);
    // A column's cell draws on a card as in a table's cell.
    expect(card?.querySelector("dd b")?.textContent).toBe("RUNNING");
  });

  it("names a card by the application's label, over its title", () => {
    const { root } = draw({ getRowLabel: ({ owner }) => `Owned by ${owner}` });
    const card = root.querySelector(".data-card");

    expect(card?.hasAttribute("aria-labelledby")).toBe(false);
    expect(card?.getAttribute("aria-label")).toMatch(/^Owned by /);
    expect(card?.querySelector("input")?.getAttribute("aria-label")).toMatch(
      /^Select Owned by /,
    );
  });

  it("selects one card and the whole page, over the provider's selection", () => {
    const { page, root, provider } = draw();
    const all = root.querySelector<HTMLInputElement>(".select-all input");
    const one = root.querySelector<HTMLInputElement>(".data-card input");
    if (all == null || one == null) throw new Error("expected the checkboxes");
    expect(root.querySelector(".select-all label")?.textContent).toBe(
      "Select all displayed machines",
    );
    expect(one.disabled).toBe(false);

    one.click();
    flushUpdates(page);
    expect(provider.store.selection.state.get().ids.size).toBe(1);
    expect(all.indeterminate).toBe(true);

    all.click();
    flushUpdates(page);
    expect(provider.store.selection.state.get().ids.size).toBe(5);
    expect(all.checked).toBe(true);
    expect(all.indeterminate).toBe(false);
  });

  it("shows on a card what a table over the same provider selects", () => {
    const provider = fivePerPage();
    const page = drawPage(
      html`<ds-data-views .provider=${provider}
        ><ds-data-views-table
          label="Machines"
          selectable
          .columns=${columns}
        ></ds-data-views-table
        ><ds-data-views-cards
          label="Machine cards"
          title-column="name"
          selectable
          .columns=${columns}
        ></ds-data-views-cards
      ></ds-data-views>`,
    );
    const find = (tag: string, selector: string) => {
      const input = page
        .querySelector(tag)
        ?.shadowRoot?.querySelector<HTMLInputElement>(selector);
      if (input == null) throw new Error(`expected ${selector} in ${tag}`);
      return input;
    };

    find("ds-data-views-cards", ".data-card input").click();
    flushUpdates(page);

    expect(find("ds-data-views-table", "tbody input").checked).toBe(true);
    expect(
      find("ds-data-views-table", "tbody tr").getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("says that it is loading, busy, and that there is nothing, politely", () => {
    const pending = draw({
      provider: createStoryProvider({ source: createPendingSource }),
    }).root;
    expect(pending.querySelector("section")?.getAttribute("aria-busy")).toBe(
      "true",
    );
    expect(pending.querySelector(".status")?.textContent).toBe("Loading…");
    expect(pending.querySelector('[role="status"]')).toBeNull();

    const empty = draw({
      provider: createStoryProvider({ source: createEmptySource }),
    }).root;
    expect(empty.querySelector('[role="status"]')?.textContent).toBe(
      "There is nothing here yet.",
    );
    expect(empty.querySelectorAll(".data-card")).toHaveLength(0);
  });

  it("throws as it draws what it cannot: no label, a title that names no column, another list", () => {
    expect(() => draw({ label: "" })).toThrow(
      "<ds-data-views-cards> requires a label",
    );
    expect(() => draw({ title: "host" })).toThrow(
      '<ds-data-views-cards> names no column "host" as its title',
    );
    expect(() =>
      // A template checks no property: a copy compiles there.
      draw({ list: [...columns] as unknown as typeof columns }),
    ).toThrow();
    expect(() =>
      draw({
        list: createColumns({
          collection: workloadCollection,
          columns: [{ field: "name" }],
        }) as unknown as typeof columns,
      }),
    ).toThrow();
  });

  it("breaks no accessibility rule, with cards and with none", async () => {
    await expectNoAxeViolations(draw().page);
    await expectNoAxeViolations(
      draw({ provider: createStoryProvider({ source: createEmptySource }) })
        .page,
    );
  });
});
