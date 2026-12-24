import type { Query, SourceRefusal } from "@canonical/dataviews-core";
import {
  buildMachine,
  createMachineProvider,
  type Machine,
  type MachineProvider,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  drawPage,
  flushUpdates,
  settlePage,
} from "../../../../../testing/index.js";
import "./RecordList.js";

const rows = [buildMachine("m-1", "alpha"), buildMachine("m-2", "beta")];

/** A sort refused while the index rebuilds. */
const rebuilding: SourceRefusal = {
  part: "sort",
  code: "unsupported-combination",
  field: "name",
  operator: null,
  reason: "the index is rebuilding",
};

/** The list over a provider, once scripts have drawn its controls. */
const drawList = async ({
  provider = createMachineProvider({ rows }).provider,
  selectable = false,
  sortField,
}: {
  readonly provider?: MachineProvider;
  readonly selectable?: boolean;
  readonly sortField?: string;
} = {}) => {
  const page = drawPage(
    html`<docs-record-list
      label="Machines"
      ?selectable=${selectable}
      .provider=${provider}
      .nameRecord=${({ name }: Machine) => name}
      .sortBy=${
        sortField === undefined
          ? undefined
          : { field: sortField, label: "Sort by host" }
      }
    ></docs-record-list>`,
  );
  await settlePage(page);
  const root = page.querySelector("docs-record-list")?.shadowRoot;
  if (root == null) throw new Error("expected the list");
  const press = (name: string): void => {
    [...root.querySelectorAll("button")]
      .find(({ textContent }) => textContent === name)
      ?.click();
    flushUpdates(page);
  };
  return {
    provider,
    root,
    press,
    readNames: () =>
      [...root.querySelectorAll("li")].map(({ textContent }) => textContent),
    readPressed: () =>
      [...root.querySelectorAll("button")].map((button) =>
        button.getAttribute("aria-pressed"),
      ),
    readRefusal: () =>
      root.querySelector('fieldset [role="status"]')?.textContent,
  };
};

describe("docs-record-list", () => {
  it("lists its provider's rows, with no control it was not asked for", async () => {
    const { readNames, root } = await drawList();

    expect(readNames()).toEqual(["alpha", "beta"]);
    expect(root.querySelector("input, button, [role=status]")).toBeNull();
  });

  it("selects a record with its checkbox, and shows a selection made elsewhere, without drawing the list again", async () => {
    const { provider, root } = await drawList({ selectable: true });
    const list = root.host as HTMLElement & { requestUpdate: () => void };
    let asked = 0;
    list.requestUpdate = () => {
      asked += 1;
    };
    const [alpha, beta] = root.querySelectorAll("input");
    expect(alpha?.getAttribute("aria-label")).toBe("Select alpha");

    alpha?.click();
    expect([...provider.store.selection.state.get().ids]).toEqual(["m-1"]);

    provider.store.selection.set(["m-2"]);
    expect(alpha?.checked).toBe(false);
    expect(beta?.checked).toBe(true);
    expect(asked).toBe(0);
  });

  it("sorts by the field it offers, and shows the direction applied", async () => {
    const { press, provider, readPressed, readRefusal } = await drawList({
      sortField: "name",
    });
    expect(readPressed()).toEqual(["false", "false"]);

    press("Sort descending");

    expect(provider.store.query.state.get().slice.sort).toEqual([
      { field: "name", direction: "desc" },
    ]);
    expect(readPressed()).toEqual(["false", "true"]);
    expect(readRefusal()).toBe("");
  });

  it("offers no sort on a field the source cannot sort by", async () => {
    const { root } = await drawList({ sortField: "status" });

    expect(root.querySelector("fieldset")).toBeNull();
  });

  it("says why the source refused a sort, and clears it once one applies", async () => {
    let refusing = true;
    const { press, provider, readRefusal } = await drawList({
      provider: createMachineProvider({
        rows,
        listRefusals: (query: Query) =>
          refusing && query.slice.sort.length > 0 ? [rebuilding] : [],
      }).provider,
      sortField: "name",
    });

    press("Sort ascending");
    expect(readRefusal()).toBe("Sort unchanged: the index is rebuilding.");
    expect(provider.store.query.state.get().slice.sort).toEqual([]);

    refusing = false;
    press("Sort ascending");
    expect(readRefusal()).toBe("");
  });

  it("refuses a value that is not a provider", () => {
    expect(() =>
      drawPage(
        html`<docs-record-list
          label="Machines"
          .provider=${{} as MachineProvider}
          .nameRecord=${({ name }: Machine) => name}
        ></docs-record-list>`,
      ),
    ).toThrow(
      "<docs-record-list> requires a provider created by createDataViewsProvider",
    );
  });

  it("leaves a provider taken away, with its rows, and follows it once it is back", async () => {
    const { provider, source } = createMachineProvider({ rows });
    const { root } = await drawList({ provider });
    const list = root.host as HTMLElement & {
      provider: MachineProvider | undefined;
    };

    list.provider = undefined;
    await settlePage(document.body);
    expect(source.readLatest().releases).toBe(1);
    expect(root.querySelector("section")).toBeNull();

    list.provider = provider;
    await settlePage(document.body);
    expect(source.calls).toHaveLength(2);
    expect(root.querySelectorAll("li")).toHaveLength(2);
  });
});
