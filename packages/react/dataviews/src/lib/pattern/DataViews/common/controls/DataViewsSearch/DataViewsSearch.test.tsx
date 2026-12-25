/**
 * The connected search part: a labelled native search input over the
 * applied search, edits that replace history rather than push it, the
 * applied value read without re-rendering on every result, text typed
 * before scripts ran applied as they take over, and the GET form the
 * baseline submits. Each case is mutation-tested against that
 * contract.
 */

import {
  DEFAULT_WINDOW,
  declareCapabilities,
  EMPTY_SLICE,
} from "@canonical/dataviews-core";
import {
  buildMachine,
  buildPage,
  createMachineProvider,
  createRecordingNavigation,
  type MachineProvider,
  machines,
  readProviderHost,
} from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, Profiler, type ReactElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { COUNTED_EXACTLY } from "../../../../../../../testing/index.js";
import * as entry from "../../../../../../index.js";
import DataViews from "../../../Provider.js";
import DataViewsSearch from "./DataViewsSearch.js";
import type { DataViewsSearchProps } from "./types.js";

const mount = (provider: MachineProvider, props: DataViewsSearchProps = {}) =>
  render(
    <DataViews provider={provider}>
      <DataViewsSearch {...props} />
    </DataViews>,
  );

const getSearchbox = (): HTMLInputElement =>
  screen.getByRole("searchbox", { name: "Search" });

describe("DataViewsSearch", () => {
  it("is exported from the package by name", () => {
    expect(Reflect.get(entry, "DataViewsSearch")).toBe(DataViewsSearch);
  });

  it("fails clearly outside a DataViews root, named as it is imported", () => {
    expect(() => render(<DataViewsSearch />)).toThrow(
      "DataViewsSearch must be used inside a DataViews root",
    );
  });

  it("throws where the source declares no search, as SavedViews does without a store, named as it is imported", () => {
    const { provider } = createMachineProvider({
      capabilities: declareCapabilities(machines, { counts: COUNTED_EXACTLY }),
    });
    expect(() => mount(provider)).toThrow(
      "DataViewsSearch requires a source that declares search",
    );
  });

  it("renders one labelled native search input, spelled as the wire spells search", () => {
    const { provider } = createMachineProvider({
      rows: [],
      navigation: createRecordingNavigation({ href: "/machines" }).navigation,
    });
    mount(provider);
    const input = getSearchbox();
    expect(input).toHaveAttribute("type", "search");
    expect(input).toHaveAttribute("name", "q");
    expect(input).toHaveValue("");
    // The label is visible, not only an attribute.
    expect(screen.getByText("Search", { selector: "label" })).toHaveAttribute(
      "for",
      input.id,
    );
  });

  it("names the input from the label, inside an unnamed search landmark", () => {
    const { provider } = createMachineProvider({ rows: [] });
    const { container } = mount(provider, { label: "Find machines" });
    expect(
      screen.getByRole("searchbox", { name: "Find machines" }),
    ).toBeInTheDocument();
    // The root is the search landmark, which a screen reader announces by
    // its role; a name repeating the input's would be read twice.
    const landmark = container.querySelector("search");
    expect(landmark).not.toHaveAttribute("aria-label");
    expect(landmark?.firstElementChild?.tagName).toBe("FORM");
  });

  it("applies every edit as it is typed, and each replaces the history entry", () => {
    const { navigation, writes } = createRecordingNavigation();
    const { provider } = createMachineProvider({ rows: [], navigation });
    mount(provider);
    writes.length = 0;
    for (const typed of ["y", "ya", "yak"]) {
      fireEvent.change(getSearchbox(), { target: { value: typed } });
      expect(provider.store.query.state.get().slice.search).toBe(typed);
    }
    expect(writes).toEqual([
      ["q=y&page=1&size=50", "replace"],
      ["q=ya&page=1&size=50", "replace"],
      ["q=yak&page=1&size=50", "replace"],
    ]);
    // Emptying the input clears the search rather than searching for nothing.
    fireEvent.change(getSearchbox(), { target: { value: "" } });
    expect(provider.store.query.state.get().slice.search).toBeNull();
    expect(writes.at(-1)).toEqual(["page=1&size=50", "replace"]);
  });

  it("shows the applied search, so Back restores it into the input", () => {
    const navigation = createRecordingNavigation({
      href: "/machines?q=alder",
    }).navigation;
    const { provider } = createMachineProvider({ rows: [], navigation });
    mount(provider);
    expect(getSearchbox()).toHaveValue("alder");
    fireEvent.change(getSearchbox(), { target: { value: "birch" } });
    expect(getSearchbox()).toHaveValue("birch");
    // Back: the location moves, the provider adopts, the input follows.
    act(() => {
      navigation.navigate(new URLSearchParams("q=alder&page=1&size=50"), {
        history: "replace",
        keepsQuery: false,
      });
    });
    expect(getSearchbox()).toHaveValue("alder");
    expect(provider.store.query.state.get().slice.search).toBe("alder");
  });

  it("reads the applied search without re-rendering on every result", () => {
    const { provider, source } = createMachineProvider();
    const rendered = vi.fn();
    render(
      <DataViews provider={provider}>
        <Profiler id="search" onRender={rendered}>
          <DataViewsSearch />
        </Profiler>
      </DataViews>,
    );
    const mounted = rendered.mock.calls.length;
    // Three publications that move no search: rows, a refresh, more rows.
    act(() => {
      source.readLatest().deliver({
        status: "succeeded",
        page: buildPage([buildMachine("m1", "alder")]),
      });
    });
    act(() => {
      provider.refresh();
    });
    act(() => {
      source.readLatest().deliver({
        status: "succeeded",
        page: buildPage([buildMachine("m2", "birch")]),
      });
    });
    expect(rendered).toHaveBeenCalledTimes(mounted);
    // A move of the search does re-render, with the new value.
    act(() => {
      readProviderHost(provider).adopt(
        {
          slice: { ...EMPTY_SLICE, search: "cedar" },
          window: DEFAULT_WINDOW,
        },
        "view",
        null,
      );
    });
    expect(rendered).toHaveBeenCalledTimes(mounted + 1);
    expect(getSearchbox()).toHaveValue("cedar");
  });

  it("is a GET form carrying the rest of the query hidden, from the first page", () => {
    const navigation = createRecordingNavigation({
      href: "/machines?tab=overview&status=failed&q=old&sort=name__asc&page=3&size=10",
    }).navigation;
    const { provider } = createMachineProvider({ rows: [], navigation });
    const { container } = mount(provider);
    const form = container.querySelector("form");
    expect(form).toHaveAttribute("method", "get");
    expect(form?.parentElement?.tagName).toBe("SEARCH");
    // Every hidden control is a parameter the destination keeps: the host's
    // own, the filter, the ordering and the size — never the search, which
    // the input submits, nor the page, which a search resets.
    const hidden = [
      ...container.querySelectorAll<HTMLInputElement>("input[type=hidden]"),
    ].map((input) => [input.name, input.value]);
    expect(hidden).toEqual([
      ["tab", "overview"],
      ["status", "failed"],
      ["sort", "name__asc"],
      ["page", "1"],
      ["size", "10"],
    ]);
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute(
      "type",
      "submit",
    );
  });

  it("follows the location's other parameters into its hidden controls", () => {
    // A host parameter can move without the query moving — a tab switch,
    // say — and the destination a submission reaches must carry the new one.
    const navigation = createRecordingNavigation({
      href: "/machines?tab=overview&status=failed",
    }).navigation;
    const { provider } = createMachineProvider({ rows: [], navigation });
    const { container } = mount(provider);
    const readHiddenTab = () =>
      container.querySelector<HTMLInputElement>('input[name="tab"]')?.value;
    expect(readHiddenTab()).toBe("overview");
    act(() => {
      navigation.navigate(
        new URLSearchParams("tab=details&status=failed&page=1&size=50"),
        { history: "replace", keepsQuery: false },
      );
    });
    expect(provider.store.query.state.get().slice.filter).toHaveLength(1);
    expect(readHiddenTab()).toBe("details");
  });

  it("intercepts a submission, which has nothing left to apply", () => {
    const { provider } = createMachineProvider({ rows: [] });
    const { container } = mount(provider);
    const form = container.querySelector("form");
    if (form === null) {
      throw new Error("expected the form");
    }
    expect(fireEvent.submit(form)).toBe(false);
  });

  it("carries no hidden control without a location, where no destination exists", () => {
    const { provider } = createMachineProvider({ rows: [] });
    const { container } = mount(provider);
    expect(container.querySelectorAll("input[type=hidden]")).toHaveLength(0);
  });

  it("passes native input props through, merges the class name and honours an id", () => {
    const { provider } = createMachineProvider({
      rows: [],
      navigation: createRecordingNavigation({ href: "/machines" }).navigation,
    });
    const { container } = mount(provider, {
      className: "mine",
      id: "machine-search",
      placeholder: "host or owner",
      autoComplete: "off",
    });
    const input = getSearchbox();
    expect(input).toHaveAttribute("id", "machine-search");
    expect(input).toHaveAttribute("placeholder", "host or owner");
    expect(input).toHaveAttribute("autocomplete", "off");
    expect(input).toHaveClass("input", "mine");
    expect(container.querySelector("form")).toHaveClass(
      "ds",
      "data-views-search",
    );
    expect(container.querySelector("form")).not.toHaveClass("mine");
    // What the part sets, the caller cannot override through the spread.
    expect(input).toHaveAttribute("type", "search");
    expect(input).toHaveAttribute("name", "q");
  });

  it("edits and follows the provider under StrictMode", () => {
    const { navigation, writes, move } = createRecordingNavigation();
    const { provider } = createMachineProvider({ rows: [], navigation });
    render(
      <StrictMode>
        <DataViews provider={provider}>
          <DataViewsSearch />
        </DataViews>
      </StrictMode>,
    );
    writes.length = 0;
    fireEvent.change(getSearchbox(), { target: { value: "yak" } });
    expect(getSearchbox()).toHaveValue("yak");
    expect(writes).toEqual([["q=yak&page=1&size=50", "replace"]]);
    act(() => {
      move("page=1&size=50");
    });
    expect(getSearchbox()).toHaveValue("");
  });

  it("hands the input to a caller's own ref, and releases it", () => {
    const { provider } = createMachineProvider({ rows: [] });
    const held = createRef<HTMLInputElement>();
    const called = vi.fn();
    const first = mount(provider, { ref: held });
    expect(held.current).toBe(getSearchbox());
    first.unmount();
    expect(held.current).toBeNull();
    const second = mount(provider, { ref: called });
    expect(called.mock.lastCall?.[0]).toBe(getSearchbox());
    second.unmount();
    expect(called.mock.lastCall?.[0]).toBeNull();
  });

  describe("over a server's markup", () => {
    /**
     * Draw the part as a server does, let the reader type into it, then
     * hydrate it.
     */
    const hydrate = async (
      params: string,
      typed: string | null,
      wrap: (provider: MachineProvider) => ReactElement = (provider) => (
        <DataViews provider={provider}>
          <DataViewsSearch />
        </DataViews>
      ),
    ) => {
      const build = () => {
        const recording = createRecordingNavigation({
          params,
          href: "/machines",
        });
        const { navigation, writes } = recording;
        return { ...createMachineProvider({ navigation }), writes };
      };
      const container = document.createElement("div");
      container.innerHTML = renderToString(wrap(build().provider));
      document.body.append(container);
      onTestFinished(() => container.remove());
      const [input] = screen.getAllByRole<HTMLInputElement>("searchbox");
      if (input === undefined) {
        throw new Error("expected the server's search input");
      }
      if (typed !== null) input.value = typed;
      const error = vi.spyOn(console, "error");
      const { provider, source, writes } = build();
      const root = await act(async () =>
        hydrateRoot(container, wrap(provider)),
      );
      onTestFinished(() => {
        act(() => root.unmount());
        error.mockRestore();
      });
      expect(error).not.toHaveBeenCalled();
      const readSearch = () => provider.store.query.state.get().slice.search;
      return { input, provider, readSearch, source, writes };
    };

    it("applies what was typed before scripts ran, once, replacing the history entry", async () => {
      const { input, readSearch, writes, source } = await hydrate("", "web");
      expect(readSearch()).toBe("web");
      expect(input).toHaveValue("web");
      expect(writes).toEqual([["q=web&page=1&size=50", "replace"]]);
      // One request, which carries it: the rows without it are never asked for.
      expect(source.calls.map(({ request }) => request.slice.search)).toEqual([
        "web",
      ]);
    });

    it("applies it once under StrictMode too", async () => {
      const { readSearch, writes } = await hydrate("", "web", (provider) => (
        <StrictMode>
          <DataViews provider={provider}>
            <DataViewsSearch />
          </DataViews>
        </StrictMode>
      ));
      expect(readSearch()).toBe("web");
      expect(writes).toEqual([["q=web&page=1&size=50", "replace"]]);
    });

    it("writes nothing where the applied search was left as it was", async () => {
      const { readSearch, writes } = await hydrate(
        "q=alder&page=1&size=50",
        null,
      );
      expect(readSearch()).toBe("alder");
      expect(writes).toEqual([]);
    });

    // An input holds no line break, so its text is not the search it shows.
    it("leaves an applied search with a line break as it was, then and later", async () => {
      const { input, readSearch, source, writes, provider } = await hydrate(
        "q=host%0A-02&page=1&size=50",
        null,
      );
      expect(input).toHaveValue("host-02");
      expect(readSearch()).toBe("host\n-02");
      expect(writes).toEqual([]);
      expect(source.calls).toHaveLength(1);
      act(() => provider.store.query.setSearch("host\r\n-03"));
      expect(input).toHaveValue("host-03");
      expect(readSearch()).toBe("host\r\n-03");
      expect(writes).toHaveLength(1);
    });

    it("applies no search where the box was emptied", async () => {
      const { input, readSearch } = await hydrate("q=alder", "");
      expect(readSearch()).toBeNull();
      expect(input).toHaveValue("");
    });

    it("keeps what one box applied where a second was left untouched", async () => {
      const { readSearch } = await hydrate("", "web", (provider) => (
        <DataViews provider={provider}>
          <DataViewsSearch label="Above" />
          <DataViewsSearch label="Below" />
        </DataViews>
      ));
      expect(readSearch()).toBe("web");
      for (const box of screen.getAllByRole("searchbox")) {
        expect(box).toHaveValue("web");
      }
    });
  });
});
