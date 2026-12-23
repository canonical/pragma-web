/**
 * The query bar over a small collection of one field of each kind: building,
 * editing and removing chips by keys and by pointer, the search, the clear
 * control, what it says, and what it re-renders.
 */

import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
  createMemoryNavigation,
  declareCapabilities,
  type NavigationAdapter,
  type Source,
} from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import {
  buildPage,
  createManualSource,
  createRecordingNavigation,
  installFakeClock,
  installPopoverStandIn,
  installResizeObserverStandIn,
  type ResizeObserverStandIn,
} from "@canonical/dataviews-core/testing";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import * as entry from "../../../../../../index.js";
import DataViews from "../../../Provider.js";
import DataViewsQueryBar from "./DataViewsQueryBar.js";
import type { DataViewsQueryBarProps } from "./types.js";

/** Every render of a chip, by its id: the render-count test reads them. */
const chipRenders = vi.hoisted(() => [] as string[]);
vi.mock(
  "../../../../../component/QueryChip/index.js",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../../../../component/QueryChip/index.js")
      >();
    const { Segment, Entry } = actual.QueryChip;
    const QueryChip = (props: Parameters<typeof actual.QueryChip>[0]) => {
      chipRenders.push(String(props.id));
      return actual.QueryChip(props);
    };
    return {
      ...actual,
      QueryChip: Object.assign(QueryChip, { Segment, Entry }),
    };
  },
);

// Every render of the bar's field: the bar renders it whenever it renders.
vi.mock(
  "../../../../../component/QueryInput/index.js",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../../../../component/QueryInput/index.js")
      >();
    return {
      ...actual,
      QueryInput: (props: Parameters<typeof actual.QueryInput>[0]) => {
        chipRenders.push("bar");
        return actual.QueryInput(props);
      },
    };
  },
);

// Every render of a quick filter's button, by its label.
vi.mock(
  "../../../../../component/FilterButton/index.js",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../../../../component/FilterButton/index.js")
      >();
    return {
      ...actual,
      FilterButton: (props: Parameters<typeof actual.FilterButton>[0]) => {
        chipRenders.push(`button:${String(props.label)}`);
        return actual.FilterButton(props);
      },
    };
  },
);

let uninstall: () => void;
beforeAll(() => {
  uninstall = installPopoverStandIn();
});
afterAll(() => uninstall());

/** One record of the collection. */
type Host = {
  readonly id: string;
  readonly name: string;
  readonly status: string;
  readonly pool: string;
  readonly memory: number;
  readonly owner?: string;
  readonly seen: string;
};

const collection = createCollection({
  identify: (host: Host) => host.id,
  fields: [
    {
      field: "status",
      kind: "choices",
      options: ["deployed", "ready", "broken"],
    },
    { field: "pool", kind: "choices", options: ["default", "gpu"] },
    {
      field: "memory",
      kind: "number",
      min: 0,
      max: 1_048_576,
      units: {
        base: "MiB",
        display: [
          { symbol: "MiB", factor: 1 },
          { symbol: "GiB", factor: 1024 },
        ],
      },
    },
    { field: "owner", kind: "presence" },
    { field: "name", kind: "text" },
    { field: "seen", kind: "date" },
  ],
});

const hosts: readonly Host[] = [
  {
    id: "h1",
    name: "web-1",
    status: "deployed",
    pool: "gpu",
    memory: 65_536,
    owner: "ana",
    seen: "2026-01-02",
  },
  {
    id: "h2",
    name: "web-2",
    status: "ready",
    pool: "default",
    memory: 8192,
    seen: "2026-02-02",
  },
  {
    id: "h3",
    name: "db-1",
    status: "broken",
    pool: "gpu",
    memory: 16_384,
    owner: "ben",
    seen: "2026-03-02",
  },
];

/** The bar over the hosts, with a place outside it for focus to go. */
const mount = ({
  query,
  navigation,
  presets,
  listRefusals,
}: {
  readonly query?: string;
  readonly navigation?: NavigationAdapter;
  readonly presets?: DataViewsQueryBarProps["presets"];
  /** Refusals the source adds to its declaration's. */
  readonly listRefusals?: Source<Host>["listRefusals"];
} = {}) => {
  const source = createArraySource({
    rows: hosts,
    collection,
    searchFields: ["name"],
  });
  const provider = createDataViewsProvider({
    collection,
    source: listRefusals === undefined ? source : { ...source, listRefusals },
    facets: ["status"],
    ...(navigation === undefined ? {} : { navigation }),
    ...(query === undefined ? {} : { initialState: { query } }),
  });
  const view = render(
    <DataViews provider={provider}>
      <DataViewsQueryBar
        data-testid="bar"
        {...(presets === undefined ? {} : { presets })}
      />
      <button type="button">Elsewhere</button>
    </DataViews>,
  );
  return { provider, view };
};

/** The bar's own entry, named for filtering, or, narrow, for searching. */
const findEntry = () =>
  screen.getByRole<HTMLInputElement>("combobox", {
    name: /^(Filter|Search) items$/,
  });
const findPart = (name: string) =>
  screen.getByRole<HTMLInputElement>("combobox", { name });
const queryPart = (name: string) => screen.queryByRole("combobox", { name });
const findChip = (name: string | RegExp) =>
  screen.queryByRole("group", { name });
const findOption = (name: string | RegExp) =>
  screen.getByRole("option", { hidden: true, name });
const readFilter = (provider: ReturnType<typeof mount>["provider"]) =>
  provider.store.query.state.get().slice.filter;
const readStatus = () =>
  document.querySelector(".ds.data-views-announcer")?.textContent ?? "";

/** Type into an input and press keys on it, as a reader does. */
const type = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });
const press = (element: Element, key: string, init: object = {}) =>
  fireEvent.keyDown(element, { key, ...init });

/** Start a clause on a field from the free-text entry. */
const startOn = async (typed: string, field = typed) => {
  act(() => findEntry().focus());
  type(findEntry(), typed);
  press(findEntry(), "Enter");
  const operator = await screen.findByRole("combobox", {
    name: `Operator for ${field}`,
  });
  return operator as HTMLInputElement;
};

describe("DataViewsQueryBar", () => {
  it("is exported from the package by name", () => {
    expect(Reflect.get(entry, "DataViewsQueryBar")).toBe(DataViewsQueryBar);
  });

  describe("the field and its props", () => {
    it("names the field from its messages, and takes the root's props", () => {
      mount();
      expect(findEntry()).toHaveAttribute("placeholder", "Search or filter");
      expect(screen.getByRole("toolbar")).toHaveAccessibleDescription(
        "Left and Right to move between filters, Enter to edit, Backspace or Delete to remove",
      );
      expect(screen.getByTestId("bar")).toHaveClass(
        "ds",
        "data-views-query-bar",
      );
    });

    it("runs a caller's root handlers beside its own", async () => {
      const onKeyDown = vi.fn();
      const onBlur = vi.fn();
      const onPointerDownCapture = vi.fn();
      const provider = createDataViewsProvider({
        collection,
        source: createArraySource({ rows: hosts, collection }),
        initialState: { query: "status=deployed" },
      });
      render(
        <DataViews provider={provider}>
          <DataViewsQueryBar
            onKeyDown={onKeyDown}
            onBlur={onBlur}
            onPointerDownCapture={onPointerDownCapture}
          />
          <button type="button">Elsewhere</button>
        </DataViews>,
      );
      const first = await screen.findByRole("button", { name: "status" });
      const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
      act(() => first.focus());
      expect(press(first, "ArrowRight")).toBe(false);
      expect(onKeyDown).toHaveBeenCalledOnce();
      // The bar's own listener moved the stop.
      expect(findEntry()).toHaveAttribute("tabindex", "0");
      fireEvent.pointerDown(first);
      expect(onPointerDownCapture).toHaveBeenCalledOnce();
      act(() => elsewhere.focus());
      expect(onBlur).toHaveBeenCalled();
    });

    it("throws on a quick filter the schema lacks, named as it is imported", () => {
      const provider = createDataViewsProvider({
        collection,
        source: createArraySource({ rows: hosts, collection }),
      });
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      expect(() =>
        render(
          <DataViews provider={provider}>
            <DataViewsQueryBar quickFilters={["status", "flavour"]} />
          </DataViews>,
        ),
      ).toThrow(
        'DataViewsQueryBar: the schema has no field "flavour" to show as a quick filter',
      );
      expect(() =>
        render(
          <DataViews provider={provider}>
            <DataViewsQueryBar presets={{ flavour: [] }} />
          </DataViews>,
        ),
      ).toThrow(
        'DataViewsQueryBar: the schema has no field "flavour" to offer presets for',
      );
      vi.restoreAllMocks();
      render(
        <DataViews provider={provider}>
          <DataViewsQueryBar quickFilters={["status"]} label="Filter hosts" />
        </DataViews>,
      );
      expect(
        screen.getByRole("combobox", { name: "Filter hosts" }),
      ).toBeInTheDocument();
    });
  });

  describe("building clauses", () => {
    it("builds a chip by keys: field, operator, values, then Enter again", async () => {
      const { provider } = mount();
      const operator = await startOn("status");
      await waitFor(() => expect(operator).toHaveFocus());
      expect(findChip("status")).toBeInTheDocument();
      // Enter with nothing typed takes the first operator.
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      await waitFor(() => expect(value).toHaveFocus());
      type(value as HTMLInputElement, "dep");
      press(value, "Enter");
      // The value joins the chip, and the Entry stays to take another.
      expect(findChip("status is deployed")).toBeInTheDocument();
      type(findPart("Value for status"), "rea");
      press(findPart("Value for status"), "Enter");
      press(findPart("Value for status"), "Enter");
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["deployed", "ready"] },
      ]);
      expect(findChip("status is any of deployed, ready")).toBeInTheDocument();
      await waitFor(() =>
        expect(readStatus()).toContain(
          "Added status is any of deployed, ready. 2 items.",
        ),
      );
    });

    it("builds a chip by pointer, committing it when focus leaves", async () => {
      const { provider } = mount();
      act(() => findEntry().focus());
      fireEvent.click(findOption("status"));
      const operator = await screen.findByRole("combobox", {
        name: "Operator for status",
      });
      act(() => operator.focus());
      fireEvent.click(findOption(/^is none of/));
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      act(() => value.focus());
      fireEvent.click(findOption(/^broken/));
      fireEvent.blur(findPart("Value for status"), {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isNone", operands: ["broken"] },
      ]);
    });

    it("reads a typed symbol as the operator, widened and said, then the value in units", async () => {
      const { provider } = mount();
      const operator = await startOn("memory");
      type(operator, ">");
      // `>` may still become `>=`.
      expect(findPart("Operator for memory")).toHaveValue(">");
      type(findPart("Operator for memory"), ">6");
      const value = await screen.findByRole("combobox", {
        name: "Value for memory",
      });
      expect(value).toHaveValue("6");
      expect(value).toHaveAccessibleDescription("Number, in MiB or GiB");
      await waitFor(() => expect(readStatus()).toContain("Read as at least"));
      type(value as HTMLInputElement, "64 GiB");
      press(value, "Enter");
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [65_536] },
      ]);
      expect(findChip(/^memory at least 64.GiB$/)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "at least" }),
      ).toHaveTextContent("≥");
    });

    it("says a typed `<` reads as at most", async () => {
      mount();
      const operator = await startOn("memory");
      type(operator, "<8");
      await waitFor(() => expect(readStatus()).toContain("Read as at most"));
    });

    it("reads a decimal with the messages' separator", async () => {
      const provider = createDataViewsProvider({
        collection,
        source: createArraySource({ rows: hosts, collection }),
      });
      render(
        <DataViews provider={provider} messages={{ decimalSeparator: "," }}>
          <DataViewsQueryBar />
        </DataViews>,
      );
      const operator = await startOn("memory");
      type(operator, ">=1,5 GiB");
      press(
        await screen.findByRole("combobox", { name: "Value for memory" }),
        "Enter",
      );
      expect(provider.store.query.state.get().slice.filter).toEqual([
        { field: "memory", operator: "gte", operands: [1536] },
      ]);
      expect(
        screen.getByRole("button", { name: /^1,5.GiB$/ }),
      ).toBeInTheDocument();
    });

    it("keeps a space in a typed value, and commits a choice on Space", async () => {
      const { provider } = mount();
      const operator = await startOn("name");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for name",
      });
      expect(press(value, " ")).toBe(true);
      type(value as HTMLInputElement, "web 1");
      press(value, "Enter");
      expect(readFilter(provider)).toEqual([
        { field: "name", operator: "is", operands: ["web 1"] },
      ]);
      const pool = await startOn("pool");
      press(pool, "Enter");
      const poolValue = await screen.findByRole("combobox", {
        name: "Value for pool",
      });
      act(() => poolValue.focus());
      // Space with nothing highlighted is text.
      expect(press(poolValue, " ")).toBe(true);
      press(poolValue, "ArrowDown");
      expect(press(poolValue, " ")).toBe(false);
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(readFilter(provider)).toContainEqual({
        field: "pool",
        operator: "isAny",
        operands: ["default"],
      });
    });

    it("offers presence's two operators, and commits it with no value", async () => {
      const { provider } = mount();
      const operator = await startOn("owner");
      act(() => operator.focus());
      fireEvent.click(findOption(/^has no value/));
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(readFilter(provider)).toEqual([
        { field: "owner", operator: "isSet", operands: [false] },
      ]);
      expect(findChip("owner has no value")).toBeInTheDocument();
    });

    it("shapes a date's Entry with its template", async () => {
      const { provider } = mount();
      const operator = await startOn("seen");
      type(operator, "<=");
      const value = await screen.findByRole("combobox", {
        name: "Value for seen",
      });
      expect(value).toHaveAccessibleDescription(/Date, format YYYY-MM-DD/);
      type(value as HTMLInputElement, "2026-02-28");
      press(value, "Enter");
      expect(readFilter(provider)).toEqual([
        { field: "seen", operator: "lte", operands: ["2026-02-28"] },
      ]);
    });

    it("writes a part typed exactly on Tab, and drops a draft incomplete past its end", async () => {
      const { provider } = mount();
      const operator = await startOn("status");
      type(operator, "is any of");
      press(operator, "Tab");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      type(value as HTMLInputElement, "ready");
      press(value, "Tab");
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
      const pool = await startOn("pool");
      type(pool, ":");
      const poolValue = await screen.findByRole("combobox", {
        name: "Value for pool",
      });
      press(poolValue, "Tab");
      await waitFor(() => expect(findChip("pool")).toBeNull());
    });

    it("takes a draft's first operator on Tab, and keeps one whose typed operator offers none", async () => {
      const { provider } = mount();
      const operator = await startOn("status");
      press(operator, "Tab");
      expect(
        await screen.findByRole("combobox", { name: "Value for status" }),
      ).toBeInTheDocument();
      expect(findChip("status is any of")).toBeInTheDocument();
      press(findPart("Value for status"), "Escape");
      if (queryPart("Value for status") !== null) {
        press(findPart("Value for status"), "Escape");
      }
      // Typed text that narrows to nothing keeps the Entry, marked and said.
      const again = await startOn("status");
      type(again, "zzz");
      press(again, "Tab");
      expect(findPart("Operator for status")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      await waitFor(() =>
        expect(readStatus()).toContain("Invalid: No matches"),
      );
      expect(readFilter(provider)).toEqual([]);
    });

    it("returns a draft's field to the entry as text on Shift+Tab from its operator", async () => {
      mount();
      const operator = await startOn("status");
      press(operator, "Tab", { shiftKey: true });
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(findEntry()).toHaveValue("status");
      expect(findChip("status")).toBeNull();
    });

    it("drops the draft with its remove control or Delete", async () => {
      mount();
      await startOn("status");
      fireEvent.click(screen.getByRole("button", { name: "Remove status" }));
      await waitFor(() => expect(findChip("status")).toBeNull());
      await startOn("status");
      press(screen.getByRole("button", { name: "status" }), "Delete");
      await waitFor(() => expect(findChip("status")).toBeNull());
    });

    it("settles an operator typed as a symbol that a longer one could continue, and its shown form", async () => {
      const { provider } = mount();
      const operator = await startOn("memory");
      type(operator, ">");
      press(findPart("Operator for memory"), "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for memory",
      });
      await waitFor(() => expect(readStatus()).toContain("Read as at least"));
      type(value as HTMLInputElement, "8 GiB");
      press(value, "Enter");
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [8192] },
      ]);
      // The symbol the chip shows types as it is.
      const again = await startOn("memory");
      type(again, "≤");
      expect(
        await screen.findByRole("combobox", { name: "Value for memory" }),
      ).toBeInTheDocument();
      // Options narrow by their symbols too.
      press(findPart("Value for memory"), "Escape");
      if (queryPart("Value for memory") !== null) {
        press(findPart("Value for memory"), "Escape");
      }
      const third = await startOn("status");
      type(third, "!");
      expect(
        screen.getByRole("option", { hidden: true, name: /^is none of/ }),
      ).toBeInTheDocument();
      type(third, "!=");
      expect(
        await screen.findByRole("combobox", { name: "Value for status" }),
      ).toBeInTheDocument();
    });

    it("takes the operator its words narrow to on Enter, and a `<` as at most", async () => {
      const { provider } = mount();
      const operator = await startOn("status");
      type(operator, "none");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      expect(findChip("status is none of")).toBeInTheDocument();
      press(value, "Escape");
      if (queryPart("Value for status") !== null) {
        press(findPart("Value for status"), "Escape");
      }
      const memory = await startOn("memory");
      type(memory, "<");
      press(findPart("Operator for memory"), "Tab");
      await waitFor(() => expect(readStatus()).toContain("Read as at most"));
      type(findPart("Value for memory"), "4096");
      press(findPart("Value for memory"), "Enter");
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "lte", operands: [4096] },
      ]);
    });
  });

  describe("editing clauses", () => {
    it("edits a value by pointer: the Entry takes the Segment's place, and a pick replaces it", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "deployed" }));
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      expect(screen.queryByRole("button", { name: "deployed" })).toBeNull();
      act(() => value.focus());
      fireEvent.click(findOption(/^ready/));
      press(findPart("Value for status"), "Enter");
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "ready" })).toHaveFocus(),
      );
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
      await waitFor(() =>
        expect(readStatus()).toContain("Changed to status is ready."),
      );
      // Escape gives the held values back; so does Enter with none picked.
      fireEvent.click(screen.getByRole("button", { name: "ready" }));
      press(findPart("Value for status"), "Escape");
      if (queryPart("Value for status") !== null) {
        press(findPart("Value for status"), "Escape");
      }
      expect(findChip("status is ready")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "ready" }));
      press(findPart("Value for status"), "Enter");
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
    });

    it("edits a chip's operator into another address, the chip keeping the stop", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "is" }));
      const operator = await screen.findByRole("combobox", {
        name: "Operator for status",
      });
      act(() => operator.focus());
      fireEvent.click(findOption(/^is none of/));
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isNone", operands: ["deployed"] },
      ]);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "is none of" }),
        ).toHaveFocus(),
      );
    });

    it("edits a typed value from its current text", async () => {
      const { provider } = mount({ query: "memory__gte=65536" });
      fireEvent.click(await screen.findByRole("button", { name: /^64.GiB$/ }));
      const value = await screen.findByRole("combobox", {
        name: "Value for memory",
      });
      expect(value).toHaveValue("64 GiB");
      type(value as HTMLInputElement, "32 GiB");
      press(value, "Enter");
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [32_768] },
      ]);
    });

    it("walks the parts with Tab and Shift+Tab, and commits past the last", async () => {
      // jsdom lays nothing out: every element counts as laid out here.
      vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
        {},
      ] as unknown as DOMRectList);
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "status" }));
      const field = await screen.findByRole("combobox", { name: "Field" });
      expect(press(field, "Tab")).toBe(false);
      const operator = await screen.findByRole("combobox", {
        name: "Operator for status",
      });
      press(operator, "Tab");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      press(value, "Tab", { shiftKey: true });
      await screen.findByRole("combobox", { name: "Operator for status" });
      press(findPart("Operator for status"), "Tab");
      act(() => findPart("Value for status").focus());
      press(findPart("Value for status"), "ArrowDown");
      press(findPart("Value for status"), "ArrowDown");
      press(findPart("Value for status"), "Tab");
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      // The pick replaced the held value, and focus left the chip forward.
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Clear filters and search" }),
        ).toHaveFocus(),
      );
      // Shift+Tab before the first part commits, and focus leaves backward.
      fireEvent.click(screen.getByRole("button", { name: "status" }));
      press(findPart("Field"), "Tab", { shiftKey: true });
      await waitFor(() => expect(queryPart("Field")).toBeNull());
      // Nothing is before the bar: focus leaves for the page.
      await waitFor(() => expect(document.body).toHaveFocus());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
      vi.restoreAllMocks();
    });

    it("keeps an invalid typed value out on Tab, and cancels on blur", async () => {
      const { provider } = mount({ query: "memory__gte=65536" });
      fireEvent.click(await screen.findByRole("button", { name: /^64.GiB$/ }));
      type(findPart("Value for memory"), "lots");
      press(findPart("Value for memory"), "Tab", { shiftKey: true });
      const operator = await screen.findByRole("combobox", {
        name: "Operator for memory",
      });
      fireEvent.blur(operator, {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [65_536] },
      ]);
      fireEvent.click(screen.getByRole("button", { name: /^64.GiB$/ }));
      type(findPart("Value for memory"), "lots");
      fireEvent.blur(findPart("Value for memory"), {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(queryPart("Value for memory")).toBeNull();
    });

    it("layers Escape: a draft dropped, an edit restored with focus on its part", async () => {
      mount({ query: "status=deployed" });
      const operator = await startOn("pool");
      // The first Escape closes the suggestions; the draft stays.
      press(operator, "Escape");
      expect(findChip("pool")).toBeInTheDocument();
      press(findPart("Operator for pool"), "Escape");
      await waitFor(() => expect(findChip("pool")).toBeNull());
      fireEvent.click(screen.getByRole("button", { name: "status" }));
      const field = await screen.findByRole("combobox", { name: "Field" });
      act(() => field.focus());
      fireEvent.click(findOption(/^pool/));
      // The clause keeps its operator, which pool is offered too.
      await screen.findByRole("combobox", { name: "Value for pool" });
      press(findPart("Value for pool"), "Escape");
      if (queryPart("Value for pool") !== null) {
        press(findPart("Value for pool"), "Escape");
      }
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "deployed" })).toHaveFocus(),
      );
      expect(findChip("status is deployed")).toBeInTheDocument();
    });

    it("keeps a field's Segment when Enter finds nothing to choose, and commits an edit unchanged", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "status" }));
      const field = await screen.findByRole("combobox", { name: "Field" });
      type(field as HTMLInputElement, "zzz");
      press(field, "Enter");
      expect(findPart("Field")).toBeInTheDocument();
      type(findPart("Field"), "");
      press(findPart("Field"), "Enter");
      await waitFor(() => expect(queryPart("Field")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["deployed"] },
      ]);
      // A Segment pressed in the chip whose Entry is open moves the Entry.
      fireEvent.click(screen.getByRole("button", { name: "deployed" }));
      fireEvent.click(screen.getByRole("button", { name: "status" }));
      expect(findPart("Field")).toBeInTheDocument();
      // A draft's field takes no Entry while it is its only Segment.
      await startOn("pool");
      fireEvent.click(screen.getByRole("button", { name: "pool" }));
      expect(findPart("Operator for pool")).toBeInTheDocument();
      // Enter on an empty value of a choice with nothing chosen waits.
      press(findPart("Operator for pool"), "Enter");
      press(
        await screen.findByRole("combobox", { name: "Value for pool" }),
        "Enter",
      );
      expect(findPart("Value for pool")).toBeInTheDocument();
    });

    it("commits a typed value left as it was, and an operator typed over a held value", async () => {
      const { provider } = mount({ query: "memory__gte=65536&pool=gpu" });
      fireEvent.click(await screen.findByRole("button", { name: /^64.GiB$/ }));
      type(findPart("Value for memory"), " ");
      press(findPart("Value for memory"), "Enter");
      await waitFor(() => expect(queryPart("Value for memory")).toBeNull());
      // A symbol typed over a held value opens the value empty, and Enter
      // with nothing typed keeps the held value.
      fireEvent.click(screen.getByRole("button", { name: "at least" }));
      type(findPart("Operator for memory"), "<=");
      expect(findPart("Value for memory")).toHaveValue("");
      press(findPart("Value for memory"), "Enter");
      await waitFor(() => expect(queryPart("Value for memory")).toBeNull());
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "lte",
        operands: [65_536],
      });
      // An operator typed with a value after it moves on to that value.
      fireEvent.click(screen.getByRole("button", { name: "at most" }));
      type(findPart("Operator for memory"), ">=32");
      expect(findPart("Value for memory")).toHaveValue("32");
      fireEvent.blur(findPart("Value for memory"), {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      // Enter with nothing typed keeps the operator an edit holds.
      fireEvent.click(screen.getByRole("button", { name: "is" }));
      press(findPart("Operator for pool"), "Enter");
      await waitFor(() => expect(queryPart("Operator for pool")).toBeNull());
      expect(readFilter(provider)).toContainEqual({
        field: "pool",
        operator: "isAny",
        operands: ["gpu"],
      });
    });

    it("reads an edited number back exactly, and writes and says nothing for an unchanged edit", async () => {
      const { provider } = mount({ query: "memory__gte=1500" });
      fireEvent.click(
        await screen.findByRole("button", { name: /^1\.46484375.GiB$/ }),
      );
      expect(findPart("Value for memory")).toHaveValue("1.46484375\u00a0GiB");
      const setPredicate = vi.spyOn(readProviderHost(provider), "setPredicate");
      installFakeClock();
      press(findPart("Value for memory"), "Enter");
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(queryPart("Value for memory")).toBeNull();
      expect(setPredicate).not.toHaveBeenCalled();
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [1500] },
      ]);
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(readStatus()).not.toContain("Changed");
      vi.restoreAllMocks();
    });

    it("keeps an edit's operator when what is typed narrows to the one it holds", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "is" }));
      type(findPart("Operator for status"), "is");
      press(findPart("Operator for status"), "Enter");
      // The Entry moves on to the value, the operator kept.
      expect(
        await screen.findByRole("combobox", { name: "Value for status" }),
      ).toBeInTheDocument();
      press(findPart("Value for status"), "Enter");
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["deployed"] },
      ]);
      // At the last part, the held value typed keeps the clause as it is.
      fireEvent.click(screen.getByRole("button", { name: "status" }));
      type(findPart("Field"), "status");
      press(findPart("Field"), "Enter");
      expect(
        await screen.findByRole("combobox", { name: "Operator for status" }),
      ).toBeInTheDocument();
    });

    it("reads what is typed in before a Segment press moves the Entry", async () => {
      const { provider } = mount({ query: "memory__gte=65536" });
      fireEvent.click(await screen.findByRole("button", { name: /^64.GiB$/ }));
      // Text that does not read stays out as the Entry moves.
      type(findPart("Value for memory"), "lots");
      fireEvent.click(screen.getByRole("button", { name: "at least" }));
      await screen.findByRole("combobox", { name: "Operator for memory" });
      fireEvent.click(screen.getByRole("button", { name: /^64.GiB$/ }));
      type(findPart("Value for memory"), "32 GiB");
      fireEvent.click(screen.getByRole("button", { name: "at least" }));
      const operator = await screen.findByRole("combobox", {
        name: "Operator for memory",
      });
      act(() => operator.focus());
      fireEvent.click(findOption(/^at most/));
      await waitFor(() => expect(queryPart("Operator for memory")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "lte", operands: [32_768] },
      ]);
    });

    it("keeps the values picked in an edit when the Entry walks back to them", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "deployed" }));
      act(() => findPart("Value for status").focus());
      fireEvent.click(findOption(/^ready/));
      press(findPart("Value for status"), "Tab", { shiftKey: true });
      await screen.findByRole("combobox", { name: "Operator for status" });
      press(findPart("Operator for status"), "Tab");
      await screen.findByRole("combobox", { name: "Value for status" });
      expect(screen.getByRole("button", { name: "ready" })).toBeInTheDocument();
      press(findPart("Value for status"), "Enter");
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
    });

    it("cancels an edit Tab cannot complete, and still leaves the bar that way", async () => {
      vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
        {},
      ] as unknown as DOMRectList);
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "status" }));
      act(() => findPart("Field").focus());
      fireEvent.click(findOption(/^pool/));
      const value = await screen.findByRole("combobox", {
        name: "Value for pool",
      });
      press(value, "Tab");
      await waitFor(() => expect(queryPart("Value for pool")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["deployed"] },
      ]);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Clear filters and search" }),
        ).toHaveFocus(),
      );
      // Left by blur instead, it is cancelled the same way.
      fireEvent.click(screen.getByRole("button", { name: "status" }));
      act(() => findPart("Field").focus());
      fireEvent.click(findOption(/^pool/));
      fireEvent.blur(
        await screen.findByRole("combobox", { name: "Value for pool" }),
        {
          relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
        },
      );
      await waitFor(() => expect(queryPart("Value for pool")).toBeNull());
      expect(findChip("status is deployed")).toBeInTheDocument();
      vi.restoreAllMocks();
    });

    it("opens the value empty after an operator typed key by key over a held value", async () => {
      const { provider } = mount({ query: "memory__gte=65536" });
      fireEvent.click(await screen.findByRole("button", { name: "at least" }));
      type(findPart("Operator for memory"), "<");
      type(findPart("Operator for memory"), "<=");
      const value = await screen.findByRole("combobox", {
        name: "Value for memory",
      });
      expect(value).toHaveValue("");
      type(value as HTMLInputElement, "3");
      type(findPart("Value for memory"), "32 GiB");
      press(findPart("Value for memory"), "Enter");
      await waitFor(() => expect(queryPart("Value for memory")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "lte", operands: [32_768] },
      ]);
    });

    it("narrows typed text on Tab as on Enter, keeping the clause where it narrows to what it holds", async () => {
      const { provider } = mount({ query: "memory__gte=65536" });
      fireEvent.click(await screen.findByRole("button", { name: "at least" }));
      type(findPart("Operator for memory"), "most");
      press(findPart("Operator for memory"), "Tab");
      expect(
        await screen.findByRole("combobox", { name: "Value for memory" }),
      ).toBeInTheDocument();
      press(findPart("Value for memory"), "Enter");
      await waitFor(() => expect(queryPart("Value for memory")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "lte", operands: [65_536] },
      ]);
      // The field part narrows too; the held field keeps the clause.
      fireEvent.click(screen.getByRole("button", { name: "memory" }));
      type(findPart("Field"), "mem");
      press(findPart("Field"), "Tab");
      expect(
        await screen.findByRole("combobox", { name: "Operator for memory" }),
      ).toBeInTheDocument();
      press(findPart("Operator for memory"), "Escape");
      if (queryPart("Operator for memory") !== null) {
        press(findPart("Operator for memory"), "Escape");
      }
      // A draft's choice value narrows to its first option and applies.
      const status = await startOn("status");
      press(status, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      type(value as HTMLInputElement, "rea");
      press(value, "Tab");
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      expect(readFilter(provider)).toContainEqual({
        field: "status",
        operator: "isAny",
        operands: ["ready"],
      });
    });
  });

  describe("ranges", () => {
    const RANGE = "memory at least 8\u00a0GiB and at most 64\u00a0GiB";

    it("shows a field's two bounds as one chip, and edits each bound's value", async () => {
      const { provider } = mount({
        query: "memory__gte=8192&memory__lte=65536",
      });
      expect(await screen.findByRole("group", { name: RANGE })).toBeVisible();
      fireEvent.click(
        screen.getByRole("button", { name: "at most 64\u00a0GiB" }),
      );
      expect(findPart("Upper bound for memory")).toHaveValue("64\u00a0GiB");
      type(findPart("Upper bound for memory"), "32 GiB");
      press(findPart("Upper bound for memory"), "Enter");
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "lte",
        operands: [32_768],
      });
      // The bound edited takes focus back once its Entry goes.
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "at most 32\u00a0GiB" }),
        ).toHaveFocus(),
      );
      // Tab writes the lower bound and moves on; Shift+Tab before the lower
      // commits and leaves.
      fireEvent.click(
        screen.getByRole("button", { name: "at least 8\u00a0GiB" }),
      );
      type(findPart("Lower bound for memory"), "16 GiB");
      press(findPart("Lower bound for memory"), "Tab");
      await waitFor(() =>
        expect(queryPart("Lower bound for memory")).toBeNull(),
      );
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "gte",
        operands: [16_384],
      });
      fireEvent.click(screen.getByRole("button", { name: "memory" }));
      press(findPart("Lower bound for memory"), "Tab", { shiftKey: true });
      await waitFor(() =>
        expect(queryPart("Lower bound for memory")).toBeNull(),
      );
      // A lower bound past the upper leaves two chips, the stop on the one
      // edited.
      fireEvent.click(
        screen.getByRole("button", { name: "at least 16\u00a0GiB" }),
      );
      type(findPart("Lower bound for memory"), "128 GiB");
      press(findPart("Lower bound for memory"), "Enter");
      await waitFor(() =>
        expect(findChip(/^memory at least 128.GiB$/)).toBeInTheDocument(),
      );
      expect(findChip(/^memory at most 32.GiB$/)).toBeInTheDocument();
      const edited = findChip(/^memory at least 128.GiB$/) as HTMLElement;
      expect(
        within(edited).getByRole("button", { name: "memory" }),
      ).toHaveAttribute("tabindex", "0");
      // An added bound the range already holds adds nothing.
      fireEvent.click(
        screen.getByRole("button", {
          name: "Remove memory at least 128\u00a0GiB",
        }),
      );
      await startOn("memory");
      type(findPart("Operator for memory"), ">=");
      type(findPart("Value for memory"), "1 GiB");
      press(findPart("Value for memory"), "Enter");
      await waitFor(() =>
        expect(
          findChip(/^memory at least 1.GiB and at most 32.GiB$/),
        ).toBeInTheDocument(),
      );
      await startOn("memory");
      type(findPart("Operator for memory"), "<=");
      type(findPart("Value for memory"), "32 GiB");
      press(findPart("Value for memory"), "Enter");
      expect(readFilter(provider)).toHaveLength(2);
    });

    it("walks a range's bounds with Tab and Shift+Tab, writing each, and leaves past either end", async () => {
      const { provider } = mount({
        query: "memory__gte=8192&memory__lte=65536",
      });
      fireEvent.click(await screen.findByRole("button", { name: "memory" }));
      type(findPart("Lower bound for memory"), "16 GiB");
      press(findPart("Lower bound for memory"), "Tab");
      expect(findPart("Upper bound for memory")).toHaveValue("64\u00a0GiB");
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "gte",
        operands: [16_384],
      });
      // Back to the lower, the upper unchanged and unwritten.
      const edit = vi.spyOn(readProviderHost(provider), "setPredicate");
      press(findPart("Upper bound for memory"), "Tab", { shiftKey: true });
      expect(findPart("Lower bound for memory")).toHaveValue("16\u00a0GiB");
      expect(edit).not.toHaveBeenCalled();
      edit.mockRestore();
      // Text that does not read stays, marked.
      type(findPart("Lower bound for memory"), "lots");
      press(findPart("Lower bound for memory"), "Tab");
      expect(findPart("Lower bound for memory")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      // Shift+Tab before the lower leaves the bar.
      type(findPart("Lower bound for memory"), "");
      press(findPart("Lower bound for memory"), "Tab", { shiftKey: true });
      await waitFor(() =>
        expect(queryPart("Lower bound for memory")).toBeNull(),
      );
      // A lower bound past the upper leaves two chips: Tab opens the other.
      fireEvent.click(screen.getByRole("button", { name: "memory" }));
      type(findPart("Lower bound for memory"), "128 GiB");
      press(findPart("Lower bound for memory"), "Tab");
      expect(findPart("Value for memory")).toHaveValue("64\u00a0GiB");
    });

    it("says why a bound the source refuses was kept, and stays on it", async () => {
      const { provider } = mount({
        query: "memory__gte=8192&memory__lte=65536",
      });
      vi.spyOn(readProviderHost(provider), "setPredicate").mockReturnValue([
        {
          part: "filter",
          code: "undeclared-field",
          field: null,
          operator: null,
          reason: "no",
        },
      ]);
      fireEvent.click(await screen.findByRole("button", { name: "memory" }));
      type(findPart("Lower bound for memory"), "16 GiB");
      press(findPart("Lower bound for memory"), "Tab");
      expect(findPart("Lower bound for memory")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      vi.restoreAllMocks();
    });

    it("ends the open bound as a stop move does when the other bound or the field is pressed", async () => {
      const { provider } = mount({
        query: "memory__gte=8192&memory__lte=65536",
      });
      fireEvent.click(
        await screen.findByRole("button", { name: "at least 8\u00a0GiB" }),
      );
      type(findPart("Lower bound for memory"), "16 GiB");
      fireEvent.click(
        screen.getByRole("button", { name: "at most 64\u00a0GiB" }),
      );
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "gte",
        operands: [16_384],
      });
      expect(findPart("Upper bound for memory")).toBeInTheDocument();
      expect(queryPart("Lower bound for memory")).toBeNull();
      // Text that does not read is cancelled, and the field opens the lower.
      type(findPart("Upper bound for memory"), "lots");
      fireEvent.click(screen.getByRole("button", { name: "memory" }));
      expect(findPart("Lower bound for memory")).toBeInTheDocument();
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "lte",
        operands: [65_536],
      });
    });

    it("returns focus to the bound edited when an edit makes a range", async () => {
      mount({ query: "memory__gte=131072&memory__lte=65536" });
      fireEvent.click(await screen.findByRole("button", { name: /^64.GiB$/ }));
      type(findPart("Value for memory"), "256 GiB");
      press(findPart("Value for memory"), "Enter");
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "at most 256\u00a0GiB" }),
        ).toHaveFocus(),
      );
      // Escape on a bound's edit returns focus to that bound.
      fireEvent.click(
        screen.getByRole("button", { name: "at most 256\u00a0GiB" }),
      );
      press(findPart("Upper bound for memory"), "Escape");
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "at most 256\u00a0GiB" }),
        ).toHaveFocus(),
      );
    });

    it("gives the open lower bound focus as the range's name is pressed", () => {
      mount({ query: "memory__gte=8192&memory__lte=65536" });
      const name = screen.getByRole("button", { name: "memory" });
      fireEvent.click(name);
      expect(findPart("Lower bound for memory")).toHaveFocus();
      act(() => name.focus());
      fireEvent.click(name);
      expect(findPart("Lower bound for memory")).toHaveFocus();
    });

    it("removes both bounds at once, by the remove control or Delete", async () => {
      const { provider } = mount({
        query: "memory__gte=8192&memory__lte=65536&pool=gpu",
      });
      const edit = vi.spyOn(readProviderHost(provider), "editPredicates");
      fireEvent.click(
        await screen.findByRole("button", { name: `Remove ${RANGE}` }),
      );
      expect(readFilter(provider)).toEqual([
        { field: "pool", operator: "isAny", operands: ["gpu"] },
      ]);
      // One write, so one step undoes it.
      expect(edit).toHaveBeenCalledOnce();
      expect(edit).toHaveBeenCalledWith(
        [
          { field: "memory", operator: "gte", nth: 0 },
          { field: "memory", operator: "lte", nth: 0 },
        ],
        [],
      );
      edit.mockRestore();
      await waitFor(() => expect(readStatus()).toContain(`Removed ${RANGE}.`));
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "memory",
          operator: "gte",
          operands: [8192],
        });
      });
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "memory",
          operator: "lte",
          operands: [65_536],
        });
      });
      press(await screen.findByRole("button", { name: "memory" }), "Delete");
      expect(readFilter(provider)).toEqual([
        { field: "pool", operator: "isAny", operands: ["gpu"] },
      ]);
    });

    it("applies an open clause before removing a range, then removes the bounds that still stand", async () => {
      const { provider } = mount({
        query: "memory__gte=8192&memory__lte=65536",
      });
      // An incomplete draft is cancelled, and the range goes.
      await startOn("pool");
      fireEvent.click(screen.getByRole("button", { name: `Remove ${RANGE}` }));
      expect(readFilter(provider)).toEqual([]);
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "memory",
          operator: "gte",
          operands: [8192],
        });
      });
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "memory",
          operator: "lte",
          operands: [65_536],
        });
      });
      // A second lower bound applied first splits the range: the pressed
      // bounds still go, in one write, and the new one stays.
      await startOn("memory");
      type(findPart("Operator for memory"), ">=");
      type(findPart("Value for memory"), "1 GiB");
      const edit = vi.spyOn(readProviderHost(provider), "editPredicates");
      fireEvent.click(
        await screen.findByRole("button", { name: `Remove ${RANGE}` }),
      );
      expect(edit).toHaveBeenCalledOnce();
      edit.mockRestore();
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [1024] },
      ]);
      await waitFor(() => expect(readStatus()).toContain(`Removed ${RANGE}.`));
      // Where a bound changed since, what goes is the range now shown.
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "memory",
          operator: "lte",
          operands: [65_536],
        });
      });
      act(() => {
        readProviderHost(provider).setPredicate(
          { field: "memory", operator: "gte", operands: [8192] },
          0,
        );
      });
      const range = await screen.findByRole("button", {
        name: `Remove ${RANGE}`,
      });
      await startOn("memory");
      type(findPart("Operator for memory"), ">=");
      type(findPart("Value for memory"), "2 GiB");
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "memory",
          operator: "lte",
          operands: [32_768],
        });
      });
      fireEvent.click(range);
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [2048] },
      ]);
    });
  });

  describe("contradictions", () => {
    const readLine = () =>
      document.querySelector(".ds.data-views-query-bar-message-line");
    const WARNING = "The memory filters cannot all hold, so nothing matches.";

    it("warns once when a commit brings clauses that cannot all hold, and merges them", async () => {
      const { provider } = mount({ query: "memory__gte=131072" });
      await startOn("memory");
      type(findPart("Operator for memory"), "<=");
      type(findPart("Value for memory"), "64 GiB");
      press(findPart("Value for memory"), "Enter");
      expect(readLine()).toHaveTextContent(WARNING);
      await waitFor(() => expect(readStatus()).toContain(WARNING));
      // Said once: what the bar draws next says nothing more of it.
      type(findEntry(), "x");
      expect(readStatus().split(WARNING)).toHaveLength(2);
      type(findEntry(), "");
      fireEvent.click(
        screen.getByRole("button", { name: "Merge the memory filters" }),
      );
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [65_536] },
        { field: "memory", operator: "lte", operands: [131_072] },
      ]);
      expect(readLine()).toBeNull();
      await waitFor(() =>
        expect(readStatus()).toContain("Merged the memory filters."),
      );
      // The chip they became takes focus.
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "memory" })).toHaveFocus(),
      );
    });

    it("shows what a link arrived with without saying it, and offers no merge where none stands out", async () => {
      const { provider } = mount({
        query: "status=deployed&status__isAny__1=ready",
      });
      const line = await waitFor(() => {
        const found = readLine();
        expect(found).not.toBeNull();
        return found;
      });
      expect(line).toHaveTextContent(
        "The status filters cannot all hold, so nothing matches.",
      );
      expect(readStatus()).not.toContain("cannot all hold");
      fireEvent.click(
        screen.getByRole("button", { name: "Merge the status filters" }),
      );
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["deployed", "ready"] },
      ]);
      act(() => {
        readProviderHost(provider).addPredicate({
          field: "owner",
          operator: "isSet",
          operands: [true],
        });
      });
      act(() => {
        readProviderHost(provider).addPredicate({
          field: "owner",
          operator: "isSet",
          operands: [false],
        });
      });
      expect(readLine()).toHaveTextContent(
        "The owner filters cannot all hold, so nothing matches.",
      );
      expect(
        screen.queryByRole("button", { name: "Merge the owner filters" }),
      ).toBeNull();
    });

    it("applies an open clause before Merge, and merges what then stands", async () => {
      const { provider } = mount({
        query:
          "status=deployed&status__isAny__1=ready&memory__gte=131072&memory__lte=65536",
      });
      // An edit that resolves the contradiction leaves nothing to merge.
      fireEvent.click(await screen.findByRole("button", { name: /^128.GiB$/ }));
      type(findPart("Value for memory"), "32 GiB");
      fireEvent.click(
        screen.getByRole("button", { name: "Merge the memory filters" }),
      );
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "gte",
        operands: [32_768],
      });
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "lte",
        operands: [65_536],
      });
      // An open draft applies first; the merge then takes what stands.
      await startOn("pool");
      fireEvent.click(
        screen.getByRole("button", { name: "Merge the status filters" }),
      );
      expect(readFilter(provider)).toContainEqual({
        field: "status",
        operator: "isAny",
        operands: ["deployed", "ready"],
      });
    });

    it("says why a merge is refused, and keeps the clauses", async () => {
      const { provider } = mount({
        query: "status=deployed&status__isAny__1=ready",
      });
      vi.spyOn(readProviderHost(provider), "editPredicates").mockReturnValue([
        {
          part: "filter",
          code: "undeclared-field",
          field: null,
          operator: null,
          reason: "no",
        },
      ]);
      fireEvent.click(
        await screen.findByRole("button", { name: "Merge the status filters" }),
      );
      await waitFor(() =>
        expect(readStatus()).toContain(
          "No. The previous restriction still applies.",
        ),
      );
      expect(readFilter(provider)).toHaveLength(2);
      vi.restoreAllMocks();
    });
  });

  describe("refused clauses", () => {
    it("shows a filter the link carried and the source refused, and clears it", async () => {
      const navigation = createRecordingNavigation({
        href: "/machines?status=melted&pool=gpu",
      }).navigation;
      const { provider } = mount({ navigation });
      const clear = await screen.findByRole("button", {
        name: "Clear status",
      });
      expect(clear.closest(".ds.query-chip")).toHaveClass("error");
      expect(clear).toHaveAccessibleDescription(/^status: .+\.$/);
      // Backspace on the empty entry lands on its clear control.
      act(() => findEntry().focus());
      press(findEntry(), "Backspace");
      await waitFor(() => expect(clear).toHaveAttribute("tabindex", "0"));
      fireEvent.click(clear);
      await waitFor(() =>
        expect(
          screen.queryByRole("button", { name: "Clear status" }),
        ).toBeNull(),
      );
      expect(provider.store.query.state.get().refused).toEqual([]);
      expect(navigation.read().toString()).toBe("pool=gpu");
      await waitFor(() => expect(readStatus()).toContain("Removed status."));
    });

    it("shows a refused clause's reason below the field, said by nothing", async () => {
      const navigation = createRecordingNavigation({
        href: "/machines?status=melted",
      }).navigation;
      mount({ navigation });
      const line = await waitFor(() => {
        const found = document.querySelector(
          ".ds.data-views-query-bar-message-line",
        );
        expect(found).not.toBeNull();
        return found as HTMLElement;
      });
      expect(line).toHaveTextContent(/^status: .*melted.*\.$/);
      expect(line.querySelector("[role=status], [aria-live]")).toBeNull();
      expect(readStatus()).not.toContain("melted");
    });

    it("clears a refused clause in memory, where its parameter is kept too", async () => {
      const navigation = createMemoryNavigation({
        params: "status=melted&pool=gpu",
      });
      mount({ navigation });
      fireEvent.click(
        await screen.findByRole("button", { name: "Clear status" }),
      );
      await waitFor(() =>
        expect(document.querySelector(".ds.query-chip.error")).toBeNull(),
      );
      expect(navigation.read().toString()).toBe("pool=gpu");
    });

    it("clears a refused clause the initial state carried, which no address holds", async () => {
      const { provider } = mount({ query: "status=melted&pool=gpu" });
      fireEvent.click(
        await screen.findByRole("button", { name: "Clear status" }),
      );
      await waitFor(() =>
        expect(document.querySelector(".ds.query-chip.error")).toBeNull(),
      );
      expect(provider.store.query.state.get().refused).toEqual([]);
      expect(readFilter(provider)).toEqual([
        { field: "pool", operator: "isAny", operands: ["gpu"] },
      ]);
      await waitFor(() => expect(readStatus()).toContain("Removed status."));
    });

    it("says nothing more when an open clause on its field replaces it", async () => {
      const navigation = createRecordingNavigation({
        href: "/machines?status=melted",
      }).navigation;
      const { provider } = mount({ navigation });
      const clear = await screen.findByRole("button", { name: "Clear status" });
      const operator = await startOn("status");
      press(operator, "Enter");
      type(findPart("Value for status"), "ready");
      press(findPart("Value for status"), "Enter");
      fireEvent.click(clear);
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
      await waitFor(() =>
        expect(readStatus()).toContain("Added status is ready"),
      );
      expect(readStatus()).not.toContain("Removed status");
    });

    it("clears it by Delete, an open clause applying first", async () => {
      const navigation = createRecordingNavigation({
        href: "/machines?status=melted",
      }).navigation;
      const { provider } = mount({ navigation });
      await screen.findByRole("button", { name: "Clear status" });
      const operator = await startOn("pool");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for pool",
      });
      type(value as HTMLInputElement, "gpu");
      press(value, "Enter");
      press(screen.getByRole("button", { name: "Clear status" }), "Delete");
      await waitFor(() =>
        expect(
          screen.queryByRole("button", { name: "Clear status" }),
        ).toBeNull(),
      );
      expect(provider.store.query.state.get().refused).toEqual([]);
      expect(readFilter(provider)).toEqual([
        { field: "pool", operator: "isAny", operands: ["gpu"] },
      ]);
    });
  });

  describe("presets", () => {
    it("offers a field's presets first, and commits the clause each resolves to", async () => {
      const since = vi.fn(
        () => ({ operator: "gte", operands: ["2026-02-01"] }) as const,
      );
      const { provider } = mount({
        presets: {
          seen: [{ label: "Since February", resolve: since }],
          status: [
            {
              label: "Not deployed",
              resolve: () => ({ operator: "isNone", operands: ["deployed"] }),
            },
          ],
        },
      });
      await startOn("seen");
      type(findPart("Operator for seen"), ">=");
      const value = findPart("Value for seen");
      act(() => value.focus());
      expect(since).not.toHaveBeenCalled();
      fireEvent.click(findOption("Since February"));
      expect(since).toHaveBeenCalledOnce();
      expect(readFilter(provider)).toEqual([
        { field: "seen", operator: "gte", operands: ["2026-02-01"] },
      ]);
      // Among a choice's values, first; Enter on it commits it.
      const operator = await startOn("status");
      press(operator, "Enter");
      const values = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      act(() => values.focus());
      expect(
        screen.getAllByRole("option", { hidden: true }).at(0),
      ).toHaveTextContent("Not deployed");
      fireEvent.click(findOption("Not deployed"));
      expect(readFilter(provider)).toContainEqual({
        field: "status",
        operator: "isNone",
        operands: ["deployed"],
      });
    });

    it("takes a preset typed whole, or the one typed text narrows to, on a typed value", async () => {
      const since = (day: string) => () =>
        ({ operator: "gte", operands: [day] }) as const;
      const { provider } = mount({
        presets: {
          seen: [
            { label: "Since February", resolve: since("2026-02-01") },
            { label: "Since March", resolve: since("2026-03-01") },
          ],
        },
      });
      await startOn("seen");
      type(findPart("Operator for seen"), ">=");
      type(findPart("Value for seen"), "since february");
      press(findPart("Value for seen"), "Enter");
      expect(readFilter(provider)).toEqual([
        { field: "seen", operator: "gte", operands: ["2026-02-01"] },
      ]);
      await startOn("seen");
      type(findPart("Operator for seen"), "<=");
      type(findPart("Value for seen"), "mar");
      press(findPart("Value for seen"), "Tab");
      expect(readFilter(provider)).toContainEqual({
        field: "seen",
        operator: "gte",
        operands: ["2026-03-01"],
      });
      // Text that narrows to both, or to none, is still marked invalid.
      await startOn("seen");
      type(findPart("Operator for seen"), "<=");
      type(findPart("Value for seen"), "since");
      press(findPart("Value for seen"), "Enter");
      expect(findPart("Value for seen")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
    });

    it("takes the value typed over a preset that only holds its text", async () => {
      const { provider } = mount({
        presets: {
          status: [
            {
              label: "Not deployed",
              resolve: () => ({ operator: "isNone", operands: ["deployed"] }),
            },
          ],
        },
      });
      const operator = await startOn("status");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      type(value as HTMLInputElement, "deployed");
      press(value, "Enter");
      press(findPart("Value for status"), "Enter");
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["deployed"] },
      ]);
      // Tab narrows the same way: a value first, the preset only after.
      fireEvent.click(
        screen.getByRole("button", { name: "Remove status is deployed" }),
      );
      expect(readFilter(provider)).toEqual([]);
      const again = await startOn("status");
      press(again, "Enter");
      type(findPart("Value for status"), "deplo");
      press(findPart("Value for status"), "Tab");
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["deployed"] },
      ]);
      expect(queryPart("Value for status")).toBeNull();
    });

    it("offers presets while an edit's held value stands untouched", async () => {
      mount({
        query: "seen__gte=2026-01-01",
        presets: {
          seen: [
            {
              label: "Since February",
              resolve: () => ({ operator: "gte", operands: ["2026-02-01"] }),
            },
          ],
        },
      });
      fireEvent.click(
        await screen.findByRole("button", { name: "2026-01-01" }),
      );
      act(() => findPart("Value for seen").focus());
      expect(findPart("Value for seen")).toHaveValue("2026-01-01");
      expect(findOption("Since February")).toBeInTheDocument();
    });

    it("offers a range's bound no preset, which would change its operator", async () => {
      mount({
        query: "memory__gte=8192&memory__lte=65536",
        presets: {
          memory: [
            {
              label: "Large",
              resolve: () => ({ operator: "gte", operands: [131_072] }),
            },
          ],
        },
      });
      fireEvent.click(
        await screen.findByRole("button", { name: "at most 64\u00a0GiB" }),
      );
      act(() => findPart("Upper bound for memory").focus());
      expect(
        screen.queryByRole("option", { hidden: true, name: "Large" }),
      ).toBeNull();
    });
  });

  describe("hydrating the server's markup", () => {
    /** The bar over a location, drawn by the server, then hydrated. */
    const hydrate = async (
      params: string,
      beforeHydrating: (container: HTMLElement) => void,
      props: DataViewsQueryBarProps = {},
    ) => {
      const build = () =>
        createDataViewsProvider({
          collection,
          source: createArraySource({
            rows: hosts,
            collection,
            searchFields: ["name"],
          }),
          navigation: createRecordingNavigation({ params, href: "/machines" })
            .navigation,
        });
      const container = document.createElement("div");
      container.innerHTML = renderToString(
        <DataViews provider={build()}>
          <DataViewsQueryBar {...props} />
        </DataViews>,
      );
      document.body.append(container);
      onTestFinished(() => container.remove());
      beforeHydrating(container);
      const error = vi.spyOn(console, "error");
      const provider = build();
      const root = await act(async () =>
        hydrateRoot(
          container,
          <DataViews provider={provider}>
            <DataViewsQueryBar {...props} />
          </DataViews>,
        ),
      );
      onTestFinished(() => {
        act(() => root.unmount());
        error.mockRestore();
      });
      return { error, provider };
    };

    it("hands a removal link's focus to the button that takes its place", async () => {
      const { error } = await hydrate("status=deployed", (container) => {
        const link = [...container.querySelectorAll("a")].find(
          (anchor) =>
            anchor.getAttribute("aria-label") === "Remove status is deployed",
        );
        link?.focus();
      });
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Remove status is deployed" }),
        ).toHaveFocus(),
      );
      expect(error).not.toHaveBeenCalled();
    });

    it("hands a word link's focus to its own quick filter's button, not another's", async () => {
      const { error } = await hydrate(
        "",
        (container) => {
          const [, poolAll] = [...container.querySelectorAll("a")].filter(
            (anchor) => anchor.textContent === "All",
          );
          poolAll?.focus();
        },
        { quickFilters: ["status", "pool"] },
      );
      const pool = screen.getByRole("group", { name: "pool" });
      await waitFor(() =>
        expect(within(pool).getByRole("button", { name: "All" })).toHaveFocus(),
      );
      expect(error).not.toHaveBeenCalled();
    });

    it("hands focus on a quick filter panel's Apply to the panel's first control", async () => {
      await hydrate(
        "",
        (container) => {
          const panel = container.querySelector<HTMLElement>(
            ".ds.filter-button-panel",
          );
          panel?.showPopover();
          panel?.querySelector<HTMLElement>('button[type="submit"]')?.focus();
        },
        { quickFilters: [{ field: "status", arrangement: "button" }] },
      );
      await waitFor(() =>
        expect(
          screen.getByRole("checkbox", { hidden: true, name: "deployed" }),
        ).toHaveFocus(),
      );
    });

    it("hands Merge's focus on to its button, by its text", async () => {
      await hydrate("memory__gte=131072&memory__lte=65536", (container) => {
        const link = [...container.querySelectorAll("a")].find(
          (anchor) => anchor.textContent === "Merge the memory filters",
        );
        link?.focus();
      });
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Merge the memory filters" }),
        ).toHaveFocus(),
      );
    });

    it("clears a refused filter with the filters, by its link before scripts and its button after", async () => {
      // A refused sort narrows nothing: no clear is its to drop.
      const href = "/hosts?status__isNone=melted&pool=gpu&sort=nope";
      const markup = renderToString(
        <DataViews
          provider={createDataViewsProvider({
            collection,
            source: createArraySource({ rows: hosts, collection }),
            navigation: createRecordingNavigation({ href }).navigation,
          })}
        >
          <DataViewsQueryBar />
        </DataViews>,
      );
      const link = markup
        .match(/<a [^>]*aria-label="Clear filters and search"[^>]*>/)
        ?.at(0)
        ?.match(/href="([^"]*)"/)
        ?.at(1)
        ?.replaceAll("&amp;", "&");
      expect(link).toBeDefined();
      // Neither the refused filter nor the applied one; the refused sort,
      // which narrows nothing, falls back and is not spelled.
      const url = new URL(link ?? "", "http://localhost");
      expect(url.pathname).toBe("/hosts");
      expect([...url.searchParams.keys()]).toEqual(["page", "size"]);
      // With scripts, the clear control removes the refusal too.
      const navigation = createRecordingNavigation({ href }).navigation;
      const { provider } = mount({ navigation });
      fireEvent.click(
        await screen.findByRole("button", { name: "Clear filters and search" }),
      );
      await waitFor(() =>
        expect(provider.store.query.state.get().refused).toEqual([]),
      );
      expect(screen.queryByRole("button", { name: "Clear status" })).toBeNull();
    });

    it("hands focus in the filters' disclosure to the entry once it goes", async () => {
      await hydrate("status=deployed", (container) => {
        const summary = container.querySelector<HTMLElement>(
          ".ds.data-views-query-bar-filters-disclosure summary",
        );
        summary?.focus();
      });
      await waitFor(() => expect(findEntry()).toHaveFocus());
    });

    it("moves no focus that no link held", async () => {
      const before = document.activeElement;
      await hydrate("status=deployed", () => {});
      await screen.findByRole("button", { name: "Remove status is deployed" });
      expect(document.activeElement).toBe(before);
    });

    it("keeps what was typed in the plain input before scripts ran", async () => {
      await hydrate("q=web", (container) => {
        const input = container.querySelector("input[name=q]");
        if (input instanceof HTMLInputElement) input.value = "web db";
      });
      await waitFor(() => expect(findEntry()).toHaveValue("web db"));
    });
  });

  describe("with an address", () => {
    it("keeps the search form once scripts run, its submission held, its links now buttons", async () => {
      const navigation = createRecordingNavigation({
        href: "/machines?status=deployed",
      }).navigation;
      mount({ navigation });
      const form = await waitFor(() => {
        const found = findEntry().form;
        if (found === null) {
          throw new Error("no search form yet");
        }
        return found;
      });
      expect(form.parentElement?.tagName).toBe("SEARCH");
      expect(form).toHaveAttribute("method", "get");
      expect(screen.getByTestId("bar")).toHaveAttribute(
        "data-hydrated",
        "true",
      );
      expect(findEntry()).toHaveAttribute("name", "q");
      const before = navigation.read().toString();
      expect(fireEvent.submit(form)).toBe(false);
      expect(navigation.read().toString()).toBe(before);
      expect(
        screen.getByRole("button", { name: "Remove status is deployed" }),
      ).toBeInTheDocument();
    });
  });

  describe("invalid input and refusals", () => {
    it("shows below the field what cannot apply, and that what applied still does", async () => {
      mount({ query: "memory__gte=65536" });
      const readLine = () =>
        document.querySelector(".ds.data-views-query-bar-message-line");
      fireEvent.click(await screen.findByRole("button", { name: /^64.GiB$/ }));
      type(findPart("Value for memory"), "16 GX");
      press(findPart("Value for memory"), "Enter");
      expect(readLine()).toHaveTextContent(
        'Invalid: "GX" is not a unit; use MiB or GiB. The previous restriction still applies.',
      );
      expect(readLine()?.querySelector("[role=alert]")).toBeNull();
      // Said as shown: the clause before still applies.
      await waitFor(() =>
        expect(readStatus()).toContain(
          "The previous restriction still applies.",
        ),
      );
      // Typing again clears it; a new clause has nothing standing before it.
      type(findPart("Value for memory"), "16 G");
      expect(readLine()).toBeNull();
      press(findPart("Value for memory"), "Escape");
      const operator = await startOn("seen");
      type(operator, ">=");
      type(findPart("Value for seen"), "soon");
      press(findPart("Value for seen"), "Enter");
      expect(readLine()).toHaveTextContent(/^Invalid: .+\.$/);
      expect(readLine()).not.toHaveTextContent("still applies");
      // The last thing said is the new clause's, with nothing standing.
      await waitFor(() => {
        const said = readStatus();
        expect(said.slice(said.lastIndexOf("Invalid:"))).not.toContain("GX");
      });
      const said = readStatus();
      expect(said.slice(said.lastIndexOf("Invalid:"))).not.toContain(
        "still applies",
      );
    });

    it("marks a typed value that does not read, and keeps the Entry", async () => {
      const { provider } = mount();
      const operator = await startOn("memory");
      type(operator, ">=");
      const value = await screen.findByRole("combobox", {
        name: "Value for memory",
      });
      type(value as HTMLInputElement, "16 GX");
      press(value, "Enter");
      expect(findPart("Value for memory")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      expect(findPart("Value for memory")).toHaveAccessibleDescription(
        /Invalid: "GX" is not a unit; use MiB or GiB/,
      );
      type(findPart("Value for memory"), "16 G");
      expect(findPart("Value for memory")).not.toHaveAttribute("aria-invalid");
      press(findPart("Value for memory"), "Enter");
      expect(findPart("Value for memory")).toHaveAccessibleDescription(
        /Enter a value to apply this restriction/,
      );
      // Over the field's maximum, the schema refuses it.
      type(findPart("Value for memory"), "2048 GiB");
      press(findPart("Value for memory"), "Enter");
      expect(findPart("Value for memory")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      expect(readFilter(provider)).toEqual([]);
    });

    it("says why a clause the source refuses did not apply, and keeps its Entry", async () => {
      const provider = createDataViewsProvider({
        collection,
        source: createArraySource({ rows: hosts, collection }),
      });
      render(
        <DataViews provider={provider}>
          <DataViewsQueryBar />
          <button type="button">Elsewhere</button>
        </DataViews>,
      );
      const operator = await startOn("status");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      vi.spyOn(readProviderHost(provider), "addPredicate").mockReturnValue([
        {
          part: "filter",
          code: "undeclared-operator",
          field: "status",
          operator: "isAny",
          reason: "not now",
        },
      ]);
      type(value as HTMLInputElement, "ready");
      press(value, "Enter");
      press(findPart("Value for status"), "Enter");
      expect(findPart("Value for status")).toHaveAccessibleDescription(
        /Invalid: not now/,
      );
      fireEvent.blur(findPart("Value for status"), {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(queryPart("Value for status")).toBeNull();
      vi.restoreAllMocks();
    });

    it("leaves the query as it stands when a removal or search is refused", async () => {
      const { provider } = mount({
        query: "status=deployed",
        listRefusals: ({ slice }) =>
          slice.search === "web"
            ? [
                {
                  part: "search",
                  code: "undeclared-field",
                  field: null,
                  operator: null,
                  reason: "no",
                },
              ]
            : [],
      });
      await screen.findByRole("button", { name: "deployed" });
      vi.spyOn(readProviderHost(provider), "removePredicate").mockReturnValue([
        {
          part: "filter",
          code: "undeclared-operator",
          field: "status",
          operator: "isAny",
          reason: "no",
        },
      ]);
      fireEvent.click(
        screen.getByRole("button", { name: "Remove status is deployed" }),
      );
      expect(findChip("status is deployed")).toBeInTheDocument();
      await waitFor(() =>
        expect(readStatus()).toContain(
          "No. The previous restriction still applies.",
        ),
      );
      type(findEntry(), "web");
      press(findEntry(), "Enter");
      expect(findEntry()).toHaveValue("web");
      vi.restoreAllMocks();
    });

    it("says why a clause committed on blur was refused", async () => {
      const { provider } = mount();
      const operator = await startOn("status");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      vi.spyOn(readProviderHost(provider), "addPredicate").mockReturnValue([
        {
          part: "filter",
          code: "undeclared-operator",
          field: "status",
          operator: "isAny",
          reason: "Not now",
        },
      ]);
      act(() => value.focus());
      fireEvent.click(findOption(/^ready/));
      fireEvent.blur(findPart("Value for status"), {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(queryPart("Value for status")).toBeNull();
      await waitFor(() => expect(readStatus()).toContain("Not now."));
      vi.restoreAllMocks();
    });

    it("says why a value does not read on Enter, and on Tab past the end keeps it marked", async () => {
      mount();
      const operator = await startOn("memory");
      type(operator, ">=");
      const value = await screen.findByRole("combobox", {
        name: "Value for memory",
      });
      type(value as HTMLInputElement, "lots");
      press(value, "Enter");
      await waitFor(() =>
        expect(readStatus()).toContain("Invalid: not a number"),
      );
      type(findPart("Value for memory"), "16 GX");
      press(findPart("Value for memory"), "Tab");
      // Nothing is thrown away: the Entry stays, marked and said.
      expect(findPart("Value for memory")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      expect(findPart("Value for memory")).toHaveValue("16 GX");
      await waitFor(() =>
        expect(readStatus()).toContain('Invalid: "GX" is not a unit'),
      );
    });
  });

  describe("the search", () => {
    it("searches what is typed when it names no field, and edits and removes the search", async () => {
      const { provider } = mount();
      act(() => findEntry().focus());
      type(findEntry(), "web");
      press(findEntry(), "Enter");
      expect(provider.store.query.state.get().slice.search).toBe("web");
      expect(findEntry()).toHaveValue("");
      expect(findChip("Search for web")).toBeInTheDocument();
      await waitFor(() =>
        expect(readStatus()).toContain("Added Search for web."),
      );
      // A second search replaces the first.
      type(findEntry(), "db");
      press(findEntry(), "Enter");
      expect(provider.store.query.state.get().slice.search).toBe("db");
      await waitFor(() =>
        expect(readStatus()).toContain("Changed to Search for db."),
      );
      // The search is edited where it is typed.
      fireEvent.click(screen.getByRole("button", { name: "db" }));
      expect(findEntry()).toHaveValue("db");
      await waitFor(() => expect(findEntry()).toHaveFocus());
      type(findEntry(), "");
      // An empty entry searches nothing.
      press(findEntry(), "Enter");
      expect(findChip("Search for")).toBeNull();
    });

    it("leaves Enter alone where something else handled it", () => {
      const { provider } = mount();
      type(findEntry(), "web");
      const event = new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      });
      event.preventDefault();
      findEntry().dispatchEvent(event);
      expect(provider.store.query.state.get().slice.search).toBeNull();
    });

    it("searches what is only the start of a field's name", async () => {
      const { provider } = mount();
      act(() => findEntry().focus());
      type(findEntry(), "sta");
      press(findEntry(), "Enter");
      expect(provider.store.query.state.get().slice.search).toBe("sta");
      expect(findChip("status")).toBeNull();
      // A field's name typed whole, case aside, starts its clause.
      type(findEntry(), "STATUS");
      press(findEntry(), "Enter");
      expect(
        await screen.findByRole("combobox", { name: "Operator for status" }),
      ).toBeInTheDocument();
    });

    it("says nothing for a search that already applies", async () => {
      const { provider } = mount({ query: "q=web" });
      await screen.findByRole("button", { name: "web" });
      const { transitions } = readProviderHost(provider);
      const before = transitions.get();
      type(findEntry(), "web");
      press(findEntry(), "Enter");
      expect(transitions.get()).toBe(before);
      expect(readStatus()).toBe("");
      expect(findEntry()).toHaveValue("");
    });
  });

  describe("removing and clearing", () => {
    it("selects the last chip with Backspace on the empty entry, and removes it", async () => {
      // The chips stand in canonical order: pool, then status.
      const { provider } = mount({ query: "status=deployed&pool=gpu" });
      await screen.findByRole("button", { name: "status" });
      act(() => findEntry().focus());
      expect(press(findEntry(), "Backspace")).toBe(false);
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "status" })).toHaveFocus(),
      );
      press(screen.getByRole("button", { name: "status" }), "Backspace");
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "pool" })).toHaveFocus(),
      );
      press(screen.getByRole("button", { name: "gpu" }), "Delete");
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(readFilter(provider)).toEqual([]);
      await waitFor(() =>
        expect(readStatus()).toContain("Removed pool is gpu."),
      );
    });

    it("removes a chip with its remove control, the stop moving to the next", async () => {
      const { provider } = mount({ query: "status=deployed&pool=gpu&q=web" });
      fireEvent.click(
        await screen.findByRole("button", { name: "Remove pool is gpu" }),
      );
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["deployed"] },
      ]);
      // The next chip takes the stop.
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "status" })).toHaveAttribute(
          "tabindex",
          "0",
        ),
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Remove Search for web" }),
      );
      expect(provider.store.query.state.get().slice.search).toBeNull();
      // Backspace on the search chip removes it too.
      type(findEntry(), "db");
      press(findEntry(), "Enter");
      press(await screen.findByRole("button", { name: "db" }), "Backspace");
      expect(provider.store.query.state.get().slice.search).toBeNull();
    });

    it("moves the stop by the place a chip holds once an open draft is applied", async () => {
      const { provider } = mount({ query: "status=deployed&pool=gpu&q=web" });
      const operator = await startOn("memory");
      type(operator, ">=");
      type(findPart("Value for memory"), "64 GiB");
      fireEvent.click(
        screen.getByRole("button", { name: "Remove status is deployed" }),
      );
      expect(readFilter(provider)).toEqual([
        { field: "pool", operator: "isAny", operands: ["gpu"] },
        { field: "memory", operator: "gte", operands: [65_536] },
      ]);
      // memory sorts ahead of status: the chip after status is the search.
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "web" })).toHaveAttribute(
          "tabindex",
          "0",
        ),
      );
      expect(screen.getByRole("button", { name: "pool" })).toHaveAttribute(
        "tabindex",
        "-1",
      );
    });

    it("clears the filters and the search, focuses the entry, and hides the control", async () => {
      const { provider } = mount({ query: "status=deployed&q=web" });
      type(findEntry(), "x");
      fireEvent.click(
        await screen.findByRole("button", { name: "Clear filters and search" }),
      );
      expect(provider.store.query.state.get().slice).toMatchObject({
        filter: [],
        search: null,
      });
      expect(findEntry()).toHaveFocus();
      expect(findEntry()).toHaveValue("");
      expect(
        screen.queryByRole("button", { name: "Clear filters and search" }),
      ).toBeNull();
    });

    it("says what clearing did, with the count", async () => {
      mount({ query: "status=deployed" });
      fireEvent.click(
        await screen.findByRole("button", { name: "Clear filters and search" }),
      );
      await waitFor(() =>
        expect(readStatus()).toContain(
          "Cleared the filters and the search. 3 items.",
        ),
      );
    });

    it("says why a clear is refused, keeping the text and the session", async () => {
      mount({
        query: "status=deployed",
        listRefusals: ({ slice }) =>
          slice.filter.length === 0
            ? [
                {
                  part: "filter",
                  code: "undeclared-field",
                  field: null,
                  operator: null,
                  reason: "no",
                },
              ]
            : [],
      });
      const clear = await screen.findByRole("button", {
        name: "Clear filters and search",
      });
      type(findEntry(), "web");
      fireEvent.click(screen.getByRole("button", { name: "deployed" }));
      await screen.findByRole("combobox", { name: "Value for status" });
      fireEvent.click(clear);
      await waitFor(() =>
        expect(readStatus()).toContain(
          "No. The previous restriction still applies.",
        ),
      );
      expect(readStatus()).not.toContain("Cleared");
      expect(findEntry()).toHaveValue("web");
      // The open edit stands.
      expect(findPart("Value for status")).toBeInTheDocument();
      vi.restoreAllMocks();
    });
  });

  describe("keys and focus", () => {
    it("moves focus to the other clause's field as one of two on a field is removed", async () => {
      mount({ query: "memory__lte=8192&memory__lte__1=1024" });
      const [, second] = screen.getAllByRole("button", {
        name: /^Remove memory/,
      });
      if (second === undefined) throw new Error("two clauses apply");
      act(() => second.focus());
      fireEvent.click(second);
      expect(screen.getByRole("button", { name: "memory" })).toHaveFocus();
      fireEvent.keyDown(document.activeElement ?? document.body, {
        key: "Delete",
      });
      expect(findEntry()).toHaveFocus();
    });

    it("commits the highlighted option when focus leaves", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "is" }));
      const operator = await screen.findByRole("combobox", {
        name: "Operator for status",
      });
      act(() => operator.focus());
      press(operator, "ArrowDown");
      press(operator, "ArrowDown");
      fireEvent.blur(operator, {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isNone", operands: ["deployed"] },
      ]);
    });

    it("commits the highlighted option when the bar's own entry is pressed", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "is" }));
      const operator = findPart("Operator for status");
      press(operator, "ArrowDown");
      fireEvent.pointerDown(findEntry());
      act(() => findEntry().focus());
      fireEvent.pointerUp(findEntry());
      fireEvent.click(findEntry());
      await waitFor(() => expect(queryPart("Operator for status")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isNone", operands: ["deployed"] },
      ]);
    });

    it("leaves a key another handler took", async () => {
      mount();
      const operator = await startOn("status");
      const event = new KeyboardEvent("keydown", {
        key: "Tab",
        bubbles: true,
        cancelable: true,
      });
      event.preventDefault();
      operator.dispatchEvent(event);
      expect(findChip("status")).toBeInTheDocument();
    });

    it("returns to the entry from a chip on Escape or a typed character", async () => {
      mount({ query: "status=deployed" });
      const field = await screen.findByRole("button", { name: "status" });
      act(() => field.focus());
      expect(press(field, "Escape")).toBe(false);
      await waitFor(() => expect(findEntry()).toHaveFocus());
      act(() => field.focus());
      expect(press(field, " ")).toBe(true);
      expect(press(field, "c", { ctrlKey: true })).toBe(true);
      expect(press(field, "p")).toBe(false);
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(findEntry()).toHaveValue("p");
    });

    it("moves the stop with the arrows, but not while the caret has text to cross", async () => {
      mount({ query: "status=deployed" });
      const first = await screen.findByRole("button", { name: "status" });
      type(findEntry(), "ab");
      findEntry().setSelectionRange(1, 1);
      expect(press(findEntry(), "ArrowLeft")).toBe(true);
      expect(press(findEntry(), "ArrowRight")).toBe(true);
      findEntry().setSelectionRange(0, 0);
      expect(press(findEntry(), "ArrowLeft")).toBe(false);
      expect(first).toHaveAttribute("tabindex", "0");
      expect(press(first, "ArrowLeft")).toBe(true);
      expect(press(first, "ArrowRight")).toBe(false);
      expect(findEntry()).toHaveAttribute("tabindex", "0");
      expect(press(first, "Home")).toBe(true);
      const clear = screen.getByRole("button", {
        name: "Clear filters and search",
      });
      expect(press(clear, "ArrowLeft")).toBe(true);
    });

    it("leaves the arrows to the caret in an open Entry", async () => {
      mount();
      const operator = await startOn("status");
      expect(press(operator, "ArrowLeft")).toBe(true);
      expect(findChip("status")).toBeInTheDocument();
    });

    it("ends an open edit as a stop move does when another chip's remove control is pressed", async () => {
      const { provider } = mount({ query: "status=deployed&pool=gpu" });
      fireEvent.click(await screen.findByRole("button", { name: "deployed" }));
      await screen.findByRole("combobox", { name: "Value for status" });
      fireEvent.click(
        screen.getByRole("button", { name: "Remove pool is gpu" }),
      );
      expect(queryPart("Value for status")).toBeNull();
      expect(readFilter(provider)).toHaveLength(1);
    });

    it("holds the stop's move during a press, so the pressed part stays put", async () => {
      const { provider } = mount({ query: "status=deployed&pool=gpu" });
      fireEvent.click(await screen.findByRole("button", { name: "deployed" }));
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      act(() => value.focus());
      const remove = screen.getByRole("button", { name: "Remove pool is gpu" });
      fireEvent.pointerDown(remove);
      act(() => value.blur());
      act(() => remove.focus());
      // The edit stands while the press lasts, its chip as wide as it was.
      expect(queryPart("Value for status")).toBeInTheDocument();
      fireEvent.pointerUp(document);
      // A press that ends with no part pressed ends the edit after a task.
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      expect(readFilter(provider)).toHaveLength(2);
      // A press on another chip's part opens that part, and its end leaves
      // the part open.
      installFakeClock();
      fireEvent.click(screen.getByRole("button", { name: "deployed" }));
      const gpu = screen.getByRole("button", { name: "gpu" });
      fireEvent.pointerDown(gpu);
      act(() => gpu.focus());
      expect(queryPart("Value for status")).toBeInTheDocument();
      fireEvent.click(gpu);
      fireEvent.pointerUp(document);
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(queryPart("Value for status")).toBeNull();
      expect(findPart("Value for pool")).toBeInTheDocument();
    });

    it("commits once focus has gone nowhere for a task, or after a press ends", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "deployed" }));
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      installFakeClock();
      act(() => value.focus());
      fireEvent.pointerDown(screen.getByRole("button", { name: "status" }));
      act(() => value.blur());
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(queryPart("Value for status")).toBeInTheDocument();
      fireEvent.pointerUp(document);
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(queryPart("Value for status")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "deployed" }));
      fireEvent.pointerDown(screen.getByRole("button", { name: "status" }));
      fireEvent.pointerCancel(document);
      act(() => {
        vi.runOnlyPendingTimers();
      });
      act(() => findPart("Value for status").focus());
      act(() => findPart("Value for status").blur());
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(queryPart("Value for status")).toBeNull();
      expect(readFilter(provider)).toHaveLength(1);
      // Focus moving within the bar commits nothing.
      fireEvent.click(screen.getByRole("button", { name: "deployed" }));
      fireEvent.blur(findPart("Value for status"), {
        relatedTarget: findEntry(),
      });
      act(() => {
        vi.runOnlyPendingTimers();
      });
      // Focus coming back before the task ends keeps the edit.
      fireEvent.blur(findPart("Value for status"));
      act(() => findPart("Value for status").focus());
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(queryPart("Value for status")).toBeInTheDocument();
    });

    it("does nothing on blur with no Entry open", () => {
      const { provider } = mount();
      act(() => findEntry().focus());
      fireEvent.blur(findEntry(), {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(readFilter(provider)).toEqual([]);
    });

    it("restores an edit that cannot commit when focus leaves, and leaves focus where it went", async () => {
      const { provider } = mount({ query: "memory__gte=65536" });
      fireEvent.click(await screen.findByRole("button", { name: /^64.GiB$/ }));
      installFakeClock();
      const value = findPart("Value for memory");
      act(() => value.focus());
      type(value, "lots");
      act(() => value.blur());
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(queryPart("Value for memory")).toBeNull();
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(document.body).toHaveFocus();
      expect(readFilter(provider)).toEqual([
        { field: "memory", operator: "gte", operands: [65_536] },
      ]);
    });

    it("applies a finished draft when the stop moves to another item in the bar", async () => {
      const { provider } = mount();
      act(() => findEntry().focus());
      fireEvent.click(findOption("status"));
      const operator = await screen.findByRole("combobox", {
        name: "Operator for status",
      });
      act(() => operator.focus());
      fireEvent.click(findOption(/^is any of/));
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      act(() => value.focus());
      fireEvent.click(findOption(/^ready/));
      // A press on the free-text entry, inside the bar.
      act(() => findEntry().focus());
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
      expect(findEntry()).toHaveFocus();
      // An incomplete draft is dropped the same way.
      const pool = await startOn("pool");
      act(() => pool.focus());
      act(() => findEntry().focus());
      await waitFor(() => expect(findChip("pool")).toBeNull());
    });

    it("keeps focus taken back into the bar as the clause it left closes", async () => {
      mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "deployed" }));
      const value = findPart("Value for status");
      const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
      act(() => {
        fireEvent.blur(value, { relatedTarget: elsewhere });
        // Something in the bar takes focus before the commit's effects run.
        findEntry().focus();
      });
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      expect(findEntry()).toHaveFocus();
    });

    it("applies an open draft when another chip's part is pressed, then opens that part", async () => {
      const { provider } = mount({ query: "status=deployed" });
      await screen.findByRole("button", { name: "deployed" });
      const memory = await startOn("memory");
      type(memory, ">=8 GiB");
      expect(findPart("Value for memory")).toHaveValue("8 GiB");
      fireEvent.click(screen.getByRole("button", { name: "deployed" }));
      expect(
        await screen.findByRole("combobox", { name: "Value for status" }),
      ).toBeInTheDocument();
      expect(readFilter(provider)).toContainEqual({
        field: "memory",
        operator: "gte",
        operands: [8192],
      });
    });

    it.each([{ isComposing: true }, { keyCode: 229 }])(
      "leaves Enter to an input method that marks it %o",
      async (mark) => {
        const { provider } = mount();
        type(findEntry(), "web");
        press(findEntry(), "Enter", mark);
        expect(provider.store.query.state.get().slice.search).toBeNull();
        const operator = await startOn("status");
        press(operator, "Enter", mark);
        expect(findPart("Operator for status")).toBeInTheDocument();
      },
    );

    it("reads a value typed exactly when focus leaves, and ends a draft when the search chip is pressed", async () => {
      const { provider } = mount({ query: "status=deployed&q=web" });
      fireEvent.click(await screen.findByRole("button", { name: "deployed" }));
      type(findPart("Value for status"), "ready");
      fireEvent.blur(findPart("Value for status"), {
        relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
      });
      expect(readFilter(provider)).toEqual([
        { field: "status", operator: "isAny", operands: ["ready"] },
      ]);
      await startOn("pool");
      fireEvent.click(screen.getByRole("button", { name: "web" }));
      await waitFor(() => expect(findChip("pool")).toBeNull());
      expect(findEntry()).toHaveValue("web");
    });
  });

  describe("announcements and suggestions", () => {
    it("says suggestions load while a server's options have not come", async () => {
      const serverCollection = createCollection({
        identify: (host: { readonly id: string; readonly zone: string }) =>
          host.id,
        fields: [{ field: "zone", kind: "choices" }],
      });
      const source = createManualSource<{
        readonly id: string;
        readonly zone: string;
      }>({
        capabilities: declareCapabilities(serverCollection, {
          filter: { zone: ["isAny"] },
          facets: ["zone"],
        }),
      });
      const provider = createDataViewsProvider({
        collection: serverCollection,
        source: source.source,
        facets: ["zone"],
      });
      render(
        <DataViews provider={provider}>
          <DataViewsQueryBar />
        </DataViews>,
      );
      const operator = await startOn("zone");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for zone",
      });
      act(() => value.focus());
      await waitFor(() =>
        expect(
          document.querySelector('.ds.query-input [role="status"]'),
        ).toHaveTextContent("Loading suggestions"),
      );
      expect(screen.queryByText("No matches")).toBeNull();
    });

    it("says there are no matches again as Down opens the list Escape closed", async () => {
      mount();
      const operator = await startOn("status");
      type(operator, "zzz");
      const region = document.querySelector('.ds.query-input [role="status"]');
      expect(region).toHaveTextContent("No matches");
      press(operator, "Escape");
      expect(operator).toHaveAttribute("aria-expanded", "false");
      expect(region).toBeEmptyDOMElement();
      press(operator, "ArrowDown");
      expect(operator).toHaveAttribute("aria-expanded", "true");
      expect(region).toHaveTextContent("No matches");
    });

    it("says nothing of no matches while a search is typed", async () => {
      mount();
      installFakeClock();
      act(() => findEntry().focus());
      type(findEntry(), "node-1");
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(
        document.querySelector('.ds.query-input [role="status"]'),
      ).toHaveTextContent("");
      expect(screen.queryByText("No matches")).toBeNull();
    });

    it("says each value picked among several, with Enter again to apply", async () => {
      mount();
      const operator = await startOn("status");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      type(value as HTMLInputElement, "dep");
      press(value, "Enter");
      await waitFor(() =>
        expect(readStatus()).toContain(
          "status is deployed. Enter again to apply it.",
        ),
      );
      // A value already picked, typed again, applies the clause as it is.
      type(findPart("Value for status"), "dep");
      press(findPart("Value for status"), "Enter");
      await waitFor(() => expect(queryPart("Value for status")).toBeNull());
      expect(findChip("status is deployed")).toBeInTheDocument();
    });

    it("says the values in the order the chip shows them, and nothing for a clause already held", async () => {
      mount({ query: "pool=gpu" });
      await screen.findByRole("button", { name: "gpu" });
      const operator = await startOn("status");
      press(operator, "Enter");
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      type(value as HTMLInputElement, "rea");
      press(value, "Enter");
      type(findPart("Value for status"), "dep");
      press(findPart("Value for status"), "Enter");
      press(findPart("Value for status"), "Enter");
      await waitFor(() =>
        expect(readStatus()).toContain(
          "Added status is any of deployed, ready.",
        ),
      );
      // Building pool is gpu again adds nothing and says nothing.
      const pool = await startOn("pool");
      press(pool, "Enter");
      const poolValue = await screen.findByRole("combobox", {
        name: "Value for pool",
      });
      installFakeClock();
      type(poolValue as HTMLInputElement, "gpu");
      press(poolValue, "Enter");
      press(findPart("Value for pool"), "Enter");
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(queryPart("Value for pool")).toBeNull();
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(readStatus()).not.toContain("Added pool");
    });
  });

  describe("changes from outside", () => {
    it("keeps an edit's Entry and text when another field changes from outside", async () => {
      const { provider } = mount({ query: "status=deployed" });
      fireEvent.click(await screen.findByRole("button", { name: "deployed" }));
      const value = await screen.findByRole("combobox", {
        name: "Value for status",
      });
      act(() => value.focus());
      type(value as HTMLInputElement, "rea");
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "pool",
          operator: "isAny",
          operands: ["gpu"],
        });
      });
      expect(findPart("Value for status")).toHaveFocus();
      expect(findPart("Value for status")).toHaveValue("rea");
      expect(findChip("pool is gpu")).toBeInTheDocument();
    });

    it("follows a change from outside with no copy of what applied", async () => {
      const { provider } = mount({ query: "status=deployed" });
      await screen.findByRole("button", { name: "deployed" });
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "status",
          operator: "isAny",
          operands: ["broken"],
        });
      });
      expect(findChip("status is broken")).toBeInTheDocument();
    });

    it("ends the session when Back moves the query", async () => {
      const navigation = createRecordingNavigation({
        href: "/machines",
      }).navigation;
      mount({ navigation });
      await startOn("status");
      act(() => {
        navigation.navigate(new URLSearchParams("q=web"), {
          history: "replace",
          keepsQuery: false,
        });
      });
      await waitFor(() => expect(findChip("status")).toBeNull());
    });
  });

  describe("render counts", () => {
    it("re-renders only the chip whose clause a commit changed", async () => {
      const provider = createDataViewsProvider({
        collection,
        source: createArraySource({ rows: hosts, collection }),
        initialState: { query: "status=deployed&pool=gpu" },
      });
      render(
        <DataViews provider={provider}>
          <DataViewsQueryBar />
        </DataViews>,
      );
      const pool = await screen.findByRole("button", { name: "gpu" });
      const status = screen.getByRole("button", { name: "deployed" });
      chipRenders.length = 0;
      act(() => {
        readProviderHost(provider).setPredicate({
          field: "status",
          operator: "isAny",
          operands: ["ready"],
        });
      });
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "ready" })).toBe(status),
      );
      expect(screen.getByRole("button", { name: "gpu" })).toBe(pool);
      // The status chip rendered, and the bar itself did not.
      expect(chipRenders).toEqual(["status__isAny__0"]);
      // A change to the chips' ids renders the bar.
      chipRenders.length = 0;
      act(() => {
        readProviderHost(provider).removePredicate("pool", "isAny", 0);
      });
      await waitFor(() => expect(chipRenders).toContain("bar"));
    });
  });

  describe("the narrow form", () => {
    let resizer: ResizeObserverStandIn;
    beforeEach(() => {
      resizer = installResizeObserverStandIn();
    });
    afterEach(() => {
      resizer.uninstall();
    });

    /** Report the bar's width, as its container lays it out. */
    const resizeBar = (width: number) =>
      act(() => {
        resizer.resize(screen.getByTestId("bar"), width);
      });

    it("summarises the filters that apply in a button that shows the sheet", () => {
      mount({ query: "status=deployed&memory__gte=1024&memory__lte=4096" });
      const summary = screen.getByRole("button", {
        name: "Filters, 2 applied",
      });
      expect(summary).toHaveClass("summary");
      expect(summary).toHaveAttribute("command", "show-modal");
      expect(summary.getAttribute("commandfor")).toBe(
        screen.getByRole("dialog", { hidden: true }).id,
      );
    });

    it("opens the sheet, where the bar speaks while it is open", async () => {
      const { provider } = mount({ query: "status=deployed&pool=gpu" });
      resizeBar(320);
      fireEvent.click(
        screen.getByRole("button", { name: "Filters, 2 applied" }),
      );
      const dialog = screen.getByRole("dialog", { name: "Filter items" });
      expect(dialog).toHaveAttribute("open");
      const sheet = within(dialog);
      fireEvent.click(
        sheet.getByRole("button", { name: "Remove status is deployed" }),
      );
      expect(readFilter(provider)).toEqual([
        { field: "pool", operator: "isAny", operands: ["gpu"] },
      ]);
      await waitFor(() =>
        expect(
          dialog.querySelector(".ds.data-views-announcer")?.textContent,
        ).toMatch(/^Removed status is deployed\./),
      );
      // The page's region, inert behind the dialog, says nothing.
      expect(
        document.querySelector("body > div > .ds.data-views-announcer")
          ?.textContent,
      ).toBe("");
      fireEvent.click(sheet.getByRole("button", { name: "Close filters" }));
      expect(dialog).not.toHaveAttribute("open");
      expect(dialog.querySelector(".body")).toBeNull();
    });

    it("closes the sheet as the bar widens, focus on the entry", () => {
      mount({ query: "status=deployed" });
      resizeBar(320);
      fireEvent.click(
        screen.getByRole("button", { name: "Filters, 1 applied" }),
      );
      const dialog = screen.getByRole("dialog", { name: "Filter items" });
      resizeBar(1024);
      expect(dialog).not.toHaveAttribute("open");
      expect(findEntry()).toHaveFocus();
      // Widening with the sheet closed moves nothing.
      screen.getByRole("button", { name: "Elsewhere" }).focus();
      resizeBar(320);
      resizeBar(1024);
      expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
    });

    it("moves focus on the summary to the entry as the bar widens", () => {
      mount({ query: "status=deployed" });
      resizeBar(320);
      const summary = screen.getByRole("button", {
        name: "Filters, 1 applied",
      });
      act(() => summary.focus());
      resizeBar(1024);
      expect(findEntry()).toHaveFocus();
    });

    it("searches only, offering no field and naming no keys, while narrow", () => {
      const { provider } = mount({ query: "status=deployed" });
      resizeBar(320);
      expect(screen.getByRole("toolbar")).not.toHaveAccessibleDescription();
      // Search-only, the entry is named and prompted for searching.
      expect(
        screen.getByRole("combobox", { name: "Search items" }),
      ).toHaveAttribute("placeholder", "Search");
      act(() => findEntry().focus());
      type(findEntry(), "status");
      expect(screen.queryAllByRole("option", { hidden: true })).toHaveLength(0);
      expect(findEntry()).toHaveAttribute("aria-expanded", "false");
      expect(findEntry()).not.toHaveAttribute("aria-controls");
      // Enter searches the text, though it names a field.
      press(findEntry(), "Enter");
      expect(provider.store.query.state.get().slice.search).toBe("status");
      expect(queryPart("Operator for status")).toBeNull();
      resizeBar(1024);
      expect(screen.getByRole("toolbar")).toHaveAccessibleDescription(
        "Left and Right to move between filters, Enter to edit, Backspace or Delete to remove",
      );
    });

    it("keeps the search in the narrow entry, which gives it to its chip once wide", () => {
      const { provider } = mount();
      resizeBar(320);
      act(() => findEntry().focus());
      type(findEntry(), "web");
      press(findEntry(), "Enter");
      expect(provider.store.query.state.get().slice.search).toBe("web");
      expect(findEntry()).toHaveValue("web");
      // The same search again writes nothing, and keeps it.
      press(findEntry(), "Enter");
      expect(findEntry()).toHaveValue("web");
      resizeBar(1024);
      expect(findEntry()).toHaveValue("");
      expect(findChip("Search for web")).toBeInTheDocument();
      resizeBar(320);
      expect(findEntry()).toHaveValue("web");
      // Moved from elsewhere, the search the entry holds follows.
      act(() => {
        provider.store.query.setSearch("db");
      });
      expect(findEntry()).toHaveValue("db");
      // Emptied, Enter clears it.
      type(findEntry(), "");
      press(findEntry(), "Enter");
      expect(provider.store.query.state.get().slice.search).toBeNull();
      expect(press(findEntry(), "Enter")).toBe(true);
    });

    it("leaves text being typed alone as the search moves, and keeps typed text as it widens", () => {
      const { provider } = mount({ query: "q=web" });
      resizeBar(320);
      type(findEntry(), "draft");
      act(() => {
        provider.store.query.setSearch("db");
      });
      expect(findEntry()).toHaveValue("draft");
      resizeBar(1024);
      expect(findEntry()).toHaveValue("draft");
    });

    it("says why clearing the narrow search was refused", async () => {
      const { provider } = mount({
        query: "q=web",
        listRefusals: ({ slice }) =>
          slice.search === null
            ? [
                {
                  part: "search",
                  code: "undeclared-field",
                  field: null,
                  operator: null,
                  reason: "the search is required",
                },
              ]
            : [],
      });
      resizeBar(320);
      type(findEntry(), "");
      press(findEntry(), "Enter");
      expect(provider.store.query.state.get().slice.search).toBe("web");
      await waitFor(() =>
        expect(readStatus()).toContain("The search is required"),
      );
    });

    it("keeps the stop on the entry: Backspace and the arrows reach no hidden chip", async () => {
      mount({ query: "status=deployed" });
      const field = await screen.findByRole("button", { name: "status" });
      resizeBar(320);
      act(() => findEntry().focus());
      expect(press(findEntry(), "Backspace")).toBe(true);
      expect(press(findEntry(), "ArrowLeft")).toBe(true);
      // The chips are the sheet's while narrow.
      expect(field).not.toBeInTheDocument();
      expect(findEntry()).toHaveFocus();
    });

    it("moves focus to the entry after Merge, and leaves it on the summary", () => {
      const query = "status=deployed&status__isAny__1=ready";
      mount({ query });
      resizeBar(320);
      const findMerge = () =>
        screen.getByRole("button", { name: "Merge the status filters" });
      act(() => findMerge().focus());
      fireEvent.click(findMerge());
      expect(findEntry()).toHaveFocus();
      cleanup();
      mount({ query });
      resizeBar(320);
      const summary = screen.getByRole("button", {
        name: "Filters, 2 applied",
      });
      act(() => summary.focus());
      // A press by mouse leaves focus where it was.
      fireEvent.click(findMerge());
      expect(summary).toHaveFocus();
    });

    it("moves the stop and focus in a chip to the entry as it narrows", async () => {
      mount({ query: "status=deployed" });
      const field = await screen.findByRole("button", { name: "status" });
      act(() => field.focus());
      await waitFor(() => expect(field).toHaveAttribute("tabindex", "0"));
      resizeBar(320);
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(field).not.toBeInTheDocument();
      resizeBar(1024);
      expect(findChip("status is deployed")).toBeInTheDocument();
    });

    it("ends a clause being built as it narrows, an incomplete one dropped", async () => {
      const { provider } = mount();
      await startOn("status");
      resizeBar(320);
      await waitFor(() => expect(queryPart("Operator for status")).toBeNull());
      await waitFor(() => expect(findEntry()).toHaveFocus());
      expect(readFilter(provider)).toEqual([]);
    });

    it("keeps the quick filters while narrow, and hides an open panel as the sheet shows", async () => {
      render(
        <DataViews
          provider={createDataViewsProvider({
            collection,
            source: createArraySource({ rows: hosts, collection }),
          })}
        >
          <DataViewsQueryBar
            data-testid="bar"
            quickFilters={[{ field: "pool", arrangement: "button" }]}
          />
        </DataViews>,
      );
      resizeBar(320);
      const trigger = screen.getByRole("button", { name: "pool" });
      fireEvent.click(trigger);
      const panel = document.getElementById(
        trigger.getAttribute("aria-controls") ?? "",
      );
      await waitFor(() => expect(panel?.matches(":popover-open")).toBe(true));
      fireEvent.click(screen.getByRole("button", { name: /^Filters/ }));
      await waitFor(() => expect(panel?.matches(":popover-open")).toBe(false));
      expect(
        screen.getByRole("dialog", { name: "Filter items" }),
      ).toHaveAttribute("open");
    });
  });

  describe("quick filters", () => {
    const provider = (query?: string) =>
      createDataViewsProvider({
        collection,
        source: createArraySource({ rows: hosts, collection }),
        ...(query === undefined ? {} : { initialState: { query } }),
      });

    it("shows each beside the field, as its field suits or as asked", () => {
      const { container } = render(
        <DataViews provider={provider()}>
          <DataViewsQueryBar
            quickFilters={[
              "status",
              "memory",
              { field: "pool", arrangement: "button" },
            ]}
          />
        </DataViews>,
      );
      const line = container.querySelector(".ds.data-views-query-bar > .line");
      expect(line?.querySelector(".ds.query-input")).not.toBeNull();
      const quick = line?.querySelector(".quick-filters") as HTMLElement;
      expect(
        within(quick).getByRole("group", { name: "status" }),
      ).toBeInTheDocument();
      expect(within(quick).getByRole("button", { name: "memory" })).toHaveClass(
        "filter-button",
      );
      expect(within(quick).getByRole("button", { name: "pool" })).toHaveClass(
        "filter-button",
      );
    });

    it("refuses words for a field without declared values, named as it is imported", () => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      expect(() =>
        render(
          <DataViews provider={provider()}>
            <DataViewsQueryBar
              quickFilters={[{ field: "owner", arrangement: "words" }]}
            />
          </DataViews>,
        ),
      ).toThrow('the quick filter "owner" can show as words only');
      expect(() =>
        render(
          <DataViews provider={provider()}>
            <DataViewsQueryBar
              quickFilters={[
                "status",
                { field: "status", arrangement: "button" },
              ]}
            />
          </DataViews>,
        ),
      ).toThrow('DataViewsQueryBar: the quick filter "status" is listed twice');
      vi.restoreAllMocks();
    });

    it("says what a quick filter's commit did, with the count", async () => {
      render(
        <DataViews provider={provider()}>
          <DataViewsQueryBar
            quickFilters={[
              "status",
              { field: "memory", arrangement: "button" },
            ]}
          />
        </DataViews>,
      );
      fireEvent.click(screen.getByRole("button", { name: "ready" }));
      await waitFor(() =>
        expect(readStatus()).toContain("Added status is ready. 1 item."),
      );
      fireEvent.click(screen.getByRole("button", { name: "deployed" }));
      await waitFor(() =>
        expect(readStatus()).toContain(
          "Changed to status is deployed. 1 item.",
        ),
      );
      fireEvent.click(screen.getByRole("button", { name: "All" }));
      await waitFor(() =>
        expect(readStatus()).toContain("Removed status is deployed. 3 items."),
      );
    });

    it("says nothing for a quick filter's commit that changes nothing", async () => {
      render(
        <DataViews provider={provider("memory__gte=65536")}>
          <DataViewsQueryBar
            quickFilters={[{ field: "memory", arrangement: "button" }]}
          />
        </DataViews>,
      );
      // Everything the announcer says, kept as it is said.
      const said: string[] = [];
      const announcer = document.querySelector(
        ".ds.data-views-announcer",
      ) as Element;
      const observer = new MutationObserver(() => {
        const text = announcer.textContent ?? "";
        if (text !== "") said.push(text);
      });
      observer.observe(announcer, {
        childList: true,
        subtree: true,
        characterData: true,
      });
      onTestFinished(() => observer.disconnect());
      const from = screen.getByRole("textbox", {
        hidden: true,
        name: "memory from",
      });
      fireEvent.change(from, { target: { value: "65536" } });
      fireEvent.keyDown(from, { key: "Enter" });
      // A commit that changes something is said once its result lands.
      fireEvent.change(from, { target: { value: "8192" } });
      fireEvent.keyDown(from, { key: "Enter" });
      // Waits for the real commit's own words: a no-op said first would
      // be an extra entry, or one that speaks of 64 GiB.
      await waitFor(() => expect(said.join("\n")).toMatch(/8\sGiB|8192/));
      expect(said).toEqual([
        expect.stringMatching(/^Changed to memory.*(8\sGiB|8192)/),
      ]);
    });

    it("ends a clause in the field before a quick filter is pressed", async () => {
      render(
        <DataViews provider={provider()}>
          <DataViewsQueryBar quickFilters={["status"]} />
        </DataViews>,
      );
      const operator = await startOn("status");
      const word = screen.getByRole("button", { name: "ready" });
      fireEvent.blur(operator, { relatedTarget: word });
      await waitFor(() => expect(queryPart("Operator for status")).toBeNull());
      fireEvent.click(word);
      expect(findChip("status is ready")).not.toBeNull();
    });

    it("keeps focus as an emptied panel removes the chip focus goes to", async () => {
      render(
        <DataViews provider={provider("memory__gte=1024")}>
          <DataViewsQueryBar
            quickFilters={[{ field: "memory", arrangement: "button" }]}
          />
        </DataViews>,
      );
      const from = screen.getByRole("textbox", {
        hidden: true,
        name: "memory from",
      });
      fireEvent.click(screen.getByRole("button", { name: /^memory, 1/ }));
      await waitFor(() => expect(from).toHaveFocus());
      fireEvent.change(from, { target: { value: "" } });
      act(() => screen.getByRole("button", { name: /^Remove memory/ }).focus());
      expect(findChip(/^memory/)).toBeNull();
      expect(findEntry()).toHaveFocus();
    });

    it("keeps focus on a quick filter's word pressed with a clause open", async () => {
      render(
        <DataViews provider={provider()}>
          <DataViewsQueryBar quickFilters={["status"]} />
        </DataViews>,
      );
      await startOn("pool");
      const all = screen.getByRole("button", { name: "All" });
      act(() => all.focus());
      fireEvent.click(all);
      await waitFor(() => expect(queryPart("Operator for pool")).toBeNull());
      expect(all).toHaveFocus();
    });

    it("says why a quick filter's typed value cannot apply", async () => {
      render(
        <DataViews provider={provider()}>
          <DataViewsQueryBar
            quickFilters={[{ field: "memory", arrangement: "button" }]}
          />
        </DataViews>,
      );
      const from = screen.getByRole("textbox", {
        hidden: true,
        name: "memory from",
      });
      fireEvent.change(from, { target: { value: "lots" } });
      fireEvent.keyDown(from, { key: "Enter" });
      await waitFor(() => expect(readStatus()).toContain("Invalid:"));
    });

    it("says why a quick filter's commit was refused", async () => {
      const source = createManualSource<Host>({
        capabilities: declareCapabilities(collection, {
          filter: { status: ["isAny"] },
        }),
        answer: () => buildPage(hosts),
        listRefusals: ({ slice }) =>
          slice.filter.length > 0
            ? [
                {
                  part: "filter",
                  code: "unsupported-combination",
                  field: "status",
                  operator: "isAny",
                  reason: "status is not filtered today",
                },
              ]
            : [],
      });
      render(
        <DataViews
          provider={createDataViewsProvider({
            collection,
            source: source.source,
          })}
        >
          <DataViewsQueryBar quickFilters={["status"]} />
        </DataViews>,
      );
      fireEvent.click(screen.getByRole("button", { name: "ready" }));
      await waitFor(() =>
        expect(readStatus()).toContain("Status is not filtered today."),
      );
    });

    it("renders no other quick filter when the bar renders for a commit", async () => {
      const held = provider("status=deployed");
      render(
        <DataViews provider={held}>
          <DataViewsQueryBar
            quickFilters={[
              { field: "status", arrangement: "button" },
              { field: "pool", arrangement: "button" },
            ]}
          />
        </DataViews>,
      );
      chipRenders.length = 0;
      act(() => {
        readProviderHost(held).setPredicate({
          field: "status",
          operator: "isAny",
          operands: ["ready", "broken"],
        });
      });
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "status, 2 applied" }),
        ).toBeInTheDocument(),
      );
      expect(chipRenders).toContain("button:status");
      expect(chipRenders).not.toContain("button:pool");
      // Removing a chip renders the bar, and still not the pool's button.
      chipRenders.length = 0;
      act(() => {
        readProviderHost(held).removePredicate("status", "isAny", 0);
      });
      await waitFor(() => expect(chipRenders).toContain("bar"));
      expect(chipRenders).not.toContain("button:pool");
    });
  });
});
