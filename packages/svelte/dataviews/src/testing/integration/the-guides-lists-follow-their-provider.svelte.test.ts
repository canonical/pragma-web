// @vitest-environment jsdom
import {
  createArraySource,
  createDataViewsProvider,
  type SourceDelivery,
  type SourceRefusal,
} from "@canonical/dataviews-core";
import {
  buildMachine,
  buildPage,
  createMachineProvider,
  type Machine,
  type MachineProvider,
  machines,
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
  GuidePage,
  loadServerPage,
  readDrawing,
} from "../../../testing/index.js";

const rows = [buildMachine("m-1", "alpha"), buildMachine("m-2", "beta")];

const failure: SourceDelivery<Machine> = {
  status: "failed",
  failure: { reason: "offline", cause: null, transient: null },
};

/** A provider over rows it holds as it is built, as a server's page needs. */
const createHolding = (held: readonly Machine[] = rows): MachineProvider =>
  createDataViewsProvider({
    collection: machines,
    source: createArraySource({ rows: held, collection: machines }),
  });

/** jsdom lays nothing out, so contrast is left to a browser. */
const listViolations = async (element: Element) =>
  (
    await axe.run(element, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
      rules: { "color-contrast": { enabled: false } },
    })
  ).violations.map(({ id }) => id);

describe("the guide's lists follow their provider", () => {
  const container = document.createElement("div");
  document.body.append(container);
  let page: ReturnType<typeof mount> | null = null;
  const draw = (props: ComponentProps<typeof GuidePage>): void => {
    page = mount(GuidePage, { target: container, props });
    flushSync();
  };
  /** One element of the page, which the test expects to be drawn. */
  const find = <TElement extends Element = HTMLElement>(
    selector: string,
  ): TElement => {
    const element = container.querySelector<TElement>(selector);
    if (element === null) throw new Error(`the page draws no ${selector}`);
    return element;
  };
  /** The names one list shows, in order. */
  const readNames = (label: string): readonly string[] =>
    Array.from(
      container.querySelectorAll(`[aria-label="${label}"] li`),
      (item) => item.textContent?.trim() ?? "",
    );
  /** What a list says of its rows, outside its sort controls. */
  const readStatus = (label: string): Element | null =>
    container.querySelector(`[aria-label="${label}"] > [data-status]`);
  afterEach(() => {
    if (page !== null) unmount(page);
    page = null;
    container.replaceChildren();
  });

  it("hydrates the server's page keeping every item, then draws the controls", async () => {
    const provider = createHolding();
    const render = await loadServerPage("renderGuidePage");
    container.innerHTML = render({ provider });
    const served = readDrawing(container);
    const items = [...container.querySelectorAll("li")];
    expect(items).toHaveLength(8);

    page = hydrate(GuidePage, { target: container, props: { provider } });
    expect(readDrawing(container)).toBe(served);
    flushSync();

    expect([...container.querySelectorAll("li")]).toEqual(items);
    expect(container.querySelectorAll("li input")).toHaveLength(4);
    expect(container.querySelectorAll("fieldset button")).toHaveLength(2);
  });

  // Each alone on the page, so that no other list observes in its place.
  it.each(["plain", "status", "standalone"] as const)(
    "observes the provider while the %s list is mounted, and stops as it leaves",
    (list) => {
      const { provider, source } = createMachineProvider();
      draw({ provider, show: [list] });
      expect(source.calls).toHaveLength(1);

      if (page !== null) unmount(page);
      page = null;

      expect(source.readLatest().releases).toBe(1);
    },
  );

  it("says its status in place of the rows, and keeps rows a refresh failed to replace", () => {
    const { provider, source } = createMachineProvider();
    const lists = ["With status", "Standalone"];
    draw({
      provider,
      show: ["status", "standalone"],
      messages: { statusPending: "Chargement…" },
      labels: { noun: { singular: "machine", plural: "machines" } },
    });
    for (const label of lists) {
      expect(find(`[aria-label="${label}"]`).ariaBusy).toBe("true");
      // Shown, and not announced.
      expect(readStatus(label)?.textContent).toContain("Chargement…");
      expect(readStatus(label)?.hasAttribute("role")).toBe(false);
    }

    source.readLatest().deliver(failure);
    flushSync();
    for (const label of lists) {
      expect(readNames(label)).toEqual([]);
      expect(readStatus(label)?.getAttribute("role")).toBe("status");
      expect(readStatus(label)?.textContent).toContain(
        "These machines could not be loaded: offline.",
      );
    }

    provider.refresh();
    source.readLatest().deliver({ status: "succeeded", page: buildPage(rows) });
    provider.refresh();
    source.readLatest().deliver(failure);
    flushSync();
    for (const label of lists) {
      expect(readNames(label)).toEqual(["alpha", "beta"]);
      expect(readStatus(label)?.textContent).toContain(
        "These machines could not be refreshed: offline.",
      );
    }
  });

  it("shares one selection with the root's table", () => {
    const provider = createHolding();
    draw({ provider });
    const beta = 'input[aria-label="Select beta"]';

    find<HTMLInputElement>(`[aria-label="Connected"] ${beta}`).click();
    flushSync();

    expect([...provider.store.selection.state.get().ids]).toEqual(["m-2"]);
    expect(find<HTMLInputElement>(`table ${beta}`).checked).toBe(true);
    expect(
      find<HTMLInputElement>(`[aria-label="Standalone"] ${beta}`).checked,
    ).toBe(true);

    provider.store.selection.clear();
    flushSync();
    expect(
      find<HTMLInputElement>(`[aria-label="Connected"] ${beta}`).checked,
    ).toBe(false);
  });

  it("sorts by the field it offers, and says why the source refused", () => {
    const rebuilding: SourceRefusal = {
      part: "sort",
      code: "unsupported-combination",
      field: "name",
      operator: null,
      reason: "the index is rebuilding",
    };
    let isRefusing = true;
    const { provider } = createMachineProvider({
      rows,
      listRefusals: (query) =>
        isRefusing && query.slice.sort.length > 0 ? [rebuilding] : [],
    });
    draw({ provider, show: ["standalone"] });
    const [, descending] =
      container.querySelectorAll<HTMLButtonElement>("fieldset button");
    const said = find("fieldset [role=status]");

    descending?.click();
    flushSync();
    expect(said.textContent).toBe("Sort unchanged: the index is rebuilding.");
    expect(descending?.ariaPressed).toBe("false");

    isRefusing = false;
    descending?.click();
    flushSync();
    expect(said.textContent).toBe("");
    expect(descending?.ariaPressed).toBe("true");
    expect(provider.store.query.state.get().slice.sort).toEqual([
      { field: "name", direction: "desc" },
    ]);
  });

  it("follows another provider given in its place", () => {
    let provider = $state.raw(createHolding());
    draw({
      get provider() {
        return provider;
      },
    });
    provider = createHolding([buildMachine("m-9", "omega")]);
    flushSync();
    for (const label of ["Plain", "With status", "Standalone", "Connected"]) {
      expect(readNames(label)).toEqual(["omega"]);
    }
  });

  it("refuses what is no provider, and a twin outside a root", () => {
    const provider = createHolding();
    expect(() =>
      draw({ provider: { ...provider }, show: ["standalone"] }),
    ).toThrow(
      "RecordList requires a provider created by createDataViewsProvider",
    );
    expect(() => draw({ provider, show: ["stray"] })).toThrow(
      "getDataViews must be used inside a DataViews root",
    );
  });

  it("breaks no accessibility rule, before scripts run and after", async () => {
    const provider = createHolding();
    const render = await loadServerPage("renderGuidePage");
    container.innerHTML = render({ provider });
    expect(await listViolations(container)).toEqual([]);
    container.replaceChildren();

    draw({ provider });
    expect(await listViolations(container)).toEqual([]);
  });
});
