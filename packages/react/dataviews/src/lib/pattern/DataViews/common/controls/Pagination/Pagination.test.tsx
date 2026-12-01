/**
 * The connected pagination part: the pagination bar, bound to the enclosing
 * root's provider. The bar's own behaviour is pinned beside it; this pins the
 * binding.
 */
import { createPage, DEFAULT_WINDOW } from "@canonical/dataviews-core";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  buildMachine,
  createMachineProvider,
} from "../../../../../../../testing/index.js";
import * as entry from "../../../../../../index.js";
import DataViews from "../../../Provider.js";
import Pagination from "./Pagination.js";

const firstOfTwo = { ...DEFAULT_WINDOW, page: 1, size: 2 };

describe("DataViews.Pagination", () => {
  it("is reachable as the composition's Pagination part", () => {
    expect(DataViews.Pagination).toBe(Pagination);
  });

  it.fails("is exported from the package by name", () => {
    expect(Reflect.get(entry, "DataViewsPagination")).toBe(Pagination);
  });

  it("fails clearly outside a DataViews root", () => {
    expect(() => render(<Pagination />)).toThrow(
      "DataViews.Pagination must be used inside a DataViews root",
    );
  });

  it.fails("fails clearly outside a DataViews root, named as it is imported", () => {
    expect(() => render(<Pagination />)).toThrow(
      "DataViewsPagination must be used inside a DataViews root",
    );
  });

  it("pages the root's provider and takes the bar's props", () => {
    const { provider, source } = createMachineProvider({
      initialState: { query: "page=1&size=2" },
    });
    render(
      <DataViews provider={provider}>
        <Pagination label="Machines pagination" className="footer" />
      </DataViews>,
    );
    // The root observed the provider, which asked for the window it started on.
    expect(source.readLatest().request.window).toEqual(firstOfTwo);
    act(() => {
      source.readLatest().deliver({
        status: "succeeded",
        page: createPage({
          rows: [buildMachine("m1", "alpha"), buildMachine("m2", "beta")],
          matched: 5,
        }),
      });
    });
    const nav = screen.getByRole("navigation", { name: "Machines pagination" });
    expect(nav).toHaveClass("ds", "data-table-pagination-bar", "footer");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Showing 1–2 out of 5 items",
    );
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(provider.store.query.state.get().window).toEqual({
      ...firstOfTwo,
      page: 2,
    });
    // The bar inside the root observes too; one run answers both.
    expect(source.readLatest().request.window).toEqual({
      ...firstOfTwo,
      page: 2,
    });
    expect(source.calls).toHaveLength(2);
  });

  it("names the records by its root's noun", () => {
    const { provider } = createMachineProvider();
    render(
      <DataViews
        provider={provider}
        labels={{ noun: { singular: "host", plural: "hosts" } }}
      >
        <Pagination />
      </DataViews>,
    );
    expect(screen.getByLabelText("Hosts per page")).toBeInTheDocument();
  });

  it("speaks its root's words, which a bar given none would not", () => {
    const { provider, source } = createMachineProvider({
      initialState: { query: "page=1&size=2" },
    });
    render(
      <DataViews
        provider={provider}
        messages={{ goToNextPage: "Suivante", rowsShown: () => "Deux lignes" }}
      >
        <Pagination />
      </DataViews>,
    );
    act(() => {
      source.readLatest().deliver({
        status: "succeeded",
        page: createPage({
          rows: [buildMachine("m1", "alpha"), buildMachine("m2", "beta")],
          matched: 5,
        }),
      });
    });
    expect(screen.getByRole("status")).toHaveTextContent("Deux lignes");
    expect(
      screen.getByRole("button", { name: "Suivante" }),
    ).toBeInTheDocument();
    // What the root leaves out stays English.
    expect(
      screen.getByRole("navigation", { name: "Pagination" }),
    ).toBeInTheDocument();
  });
});
