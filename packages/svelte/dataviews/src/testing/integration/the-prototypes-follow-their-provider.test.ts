// @vitest-environment jsdom
import type { Source } from "@canonical/dataviews-core";
import {
  createMachineSource,
  type Machine,
} from "@canonical/dataviews-core/testing";
import axe from "axe-core";
import {
  type ComponentProps,
  flushSync,
  hydrate,
  mount,
  unmount,
} from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import {
  createPrototypesProvider,
  loadServerPage,
  PrototypesPage,
  readDrawing,
  rows,
  shout,
} from "../../../testing/index.js";

/** jsdom lays nothing out, so contrast is left to a browser. */
const RULES: axe.RunOptions = {
  runOnly: {
    type: "tag",
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
  },
  rules: { "color-contrast": { enabled: false } },
};

/** The rules a page breaks, each with the elements that break it. */
const listViolations = async (element: Element) =>
  (await axe.run(element, RULES)).violations.map((violation) => ({
    rule: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));

/** The machines, answering the opening query and holding every other. */
const createRefreshingSource = (): Source<Machine> => {
  const source = createMachineSource();
  let opening: string | undefined;
  return {
    ...source,
    execute: (request, deliver) => {
      const slice = JSON.stringify(request.slice);
      opening ??= slice;
      return slice === opening
        ? source.execute(request, deliver)
        : () => undefined;
    },
  };
};

/** The first machine, which heads the first row and the first card. */
const first = rows.at(0) ?? { name: "", status: "running" as const };

describe("the prototypes follow their provider", () => {
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount> | null = null;
  const draw = (provider = createPrototypesProvider()) => {
    page = mount(PrototypesPage, { target: container, props: { provider } });
    flushSync();
    return provider;
  };
  /** One element of the page, which the test expects to be drawn. */
  const find = <TElement extends Element = HTMLElement>(
    selector: string,
  ): TElement => {
    const element = container.querySelector<TElement>(selector);
    if (element === null) throw new Error(`the page draws no ${selector}`);
    return element;
  };
  /** Press the button of a switch's choice that offers a renderer. */
  const choose = (name: string): void => {
    const button = [
      ...container.querySelectorAll<HTMLElement>(".choice button"),
    ].find(({ textContent }) => textContent === name);
    if (button === undefined) throw new Error(`no choice offers ${name}`);
    button.click();
    flushSync();
  };
  /** The counts a bar chart's own table lists, by value. */
  const readCounts = (figure: string): Readonly<Record<string, string>> =>
    Object.fromEntries(
      Array.from(
        container.querySelectorAll(`${figure} .data tbody tr`),
        (row) => [
          row.querySelector("th")?.textContent ?? "",
          row.querySelector("td")?.textContent ?? "",
        ],
      ),
    );
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
    container.replaceChildren();
  });

  it("draws the server's page afresh, and hydrates it keeping every card and drawing", async () => {
    const provider = createPrototypesProvider();
    const render = await loadServerPage("renderPrototypesPage");
    container.innerHTML = render({ provider });
    const served = readDrawing(container);
    const servedCards = [...container.querySelectorAll(".data-card")];
    const servedDrawings = [...container.querySelectorAll("svg.chart")];
    expect(servedCards).toHaveLength(5);
    expect(servedDrawings).toHaveLength(3);
    expect(container.querySelector(".choice")).toBeNull();
    expect(find<HTMLInputElement>(".data-card input").disabled).toBe(true);

    const apart = document.createElement("div");
    const afresh = mount(PrototypesPage, {
      target: apart,
      props: { provider },
    });
    expect(readDrawing(apart)).toBe(served);
    unmount(afresh);

    page = hydrate(PrototypesPage, { target: container, props: { provider } });
    expect(readDrawing(container)).toBe(served);
    flushSync();

    expect([...container.querySelectorAll(".data-card")]).toEqual(servedCards);
    expect([...container.querySelectorAll("svg.chart")]).toEqual(
      servedDrawings,
    );
    // Scripts have taken over: the checkboxes work, and each switch offers
    // its renderers.
    expect(find<HTMLInputElement>(".data-card input").disabled).toBe(false);
    expect(find<HTMLInputElement>(".select-all input").disabled).toBe(false);
    expect(container.querySelectorAll(".choice")).toHaveLength(2);
    expect(
      Array.from(container.querySelectorAll(".choice button"), (button) =>
        button.getAttribute("aria-pressed"),
      ),
    ).toEqual(["true", "false", "true", "false"]);
  });

  it("draws the chosen renderer alone, over the one selection", () => {
    const provider = draw();
    find<HTMLInputElement>('[data-renderer="table"] tbody input').click();
    flushSync();
    expect(provider.store.selection.state.get().ids.size).toBe(1);

    choose("Cards");

    expect(container.querySelector('[data-renderer="table"]')).toBeNull();
    const card = find('[data-renderer="cards"] .data-card');
    expect(card.querySelector<HTMLInputElement>("input")?.checked).toBe(true);
    expect(card.querySelector("input")?.getAttribute("aria-label")).toBe(
      `Select ${first.name}`,
    );
    // The card is named by the title it shows, and draws the column's cell.
    expect(
      document.getElementById(card.getAttribute("aria-labelledby") ?? "")
        ?.textContent,
    ).toBe(first.name);
    expect(card.querySelector("dd b")?.textContent).toBe(shout(first.status));
  });

  it("selects and clears the page from the cards, as a table over the provider shows", () => {
    const provider = draw();
    const all = find<HTMLInputElement>(".ds.data-cards .select-all input");
    const one = find<HTMLInputElement>(".ds.data-cards .data-card input");

    one.click();
    flushSync();
    expect(all.indeterminate).toBe(true);
    expect(
      find<HTMLInputElement>('[data-renderer="table"] tbody input').checked,
    ).toBe(true);

    all.click();
    flushSync();
    expect(provider.store.selection.state.get().ids.size).toBe(5);
    expect(all.indeterminate).toBe(false);
    expect(all.checked).toBe(true);
  });

  it("draws a facet again as a filter narrows it, and keeps its own field's counts", () => {
    const provider = draw();
    const bars = "figure.ds.data-chart";
    /** The name of the range chart's drawing, which says its two ends. */
    const readRange = () =>
      find("figure.ds.data-chart ~ figure svg.chart").getAttribute(
        "aria-label",
      );
    expect(readCounts(bars).running).toBe("6");
    expect(readRange()).toBe("Cores: a range chart from 2 to 64");

    provider.store.query.setPredicate({
      field: "status",
      operator: "isAny",
      operands: ["failed"],
    });
    flushSync();

    // A facet lifts its own field's filter; the range reads the rows kept.
    expect(readCounts(bars).running).toBe("6");
    expect(readRange()).toBe("Cores: a range chart from 2 to 8");
  });

  it("keeps its last drawing in view, and from assistive technology, while the next is on its way", () => {
    const provider = draw(createPrototypesProvider(createRefreshingSource()));
    const figure = find("figure.ds.data-chart");
    expect(figure.querySelector(".drawing")?.hasAttribute("aria-hidden")).toBe(
      false,
    );
    expect(figure.querySelector(".status")).toBeNull();

    provider.store.query.setPredicate({
      field: "status",
      operator: "isAny",
      operands: ["failed"],
    });
    flushSync();

    expect(figure.getAttribute("aria-busy")).toBe("true");
    expect(figure.querySelector(".status")?.textContent).toBe("Loading…");
    expect(figure.querySelector(".drawing")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("refuses what it cannot draw, as it mounts", () => {
    const refuse = (props: Partial<ComponentProps<typeof PrototypesPage>>) => {
      const provider = createPrototypesProvider();
      return () =>
        mount(PrototypesPage, {
          target: container,
          props: { provider, ...props },
        });
    };

    expect(refuse({ offered: "none" })).toThrow(
      "RendererSwitch requires at least one renderer",
    );
    expect(refuse({ offered: "twice" })).toThrow(
      "RendererSwitch requires a distinct id for each renderer",
    );
    expect(refuse({ title: "host" })).toThrow(
      'DataViewsCards names no column "host" as its title',
    );
    expect(refuse({ counted: "owner" })).toThrow(
      'DataViewsChart names "owner", which the source does not facet',
    );
    expect(refuse({ counted: "cores" })).toThrow(
      'DataViewsChart of type "bar" draws values, and "cores" is a range',
    );
    expect(refuse({ measured: "status" })).toThrow(
      'DataViewsChart of type "range" draws a number field, and "status" is not one',
    );
  });

  it("breaks no accessibility rule, before scripts run and after, whichever renderer shows", async () => {
    const render = await loadServerPage("renderPrototypesPage");
    container.innerHTML = render({ provider: createPrototypesProvider() });
    expect(await listViolations(container)).toEqual([]);
    container.replaceChildren();

    draw();
    expect(await listViolations(container)).toEqual([]);
    choose("Cards");
    choose("Table");
    expect(await listViolations(container)).toEqual([]);
  });
});
