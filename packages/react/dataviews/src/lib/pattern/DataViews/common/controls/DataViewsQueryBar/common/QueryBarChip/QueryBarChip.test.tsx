/**
 * One clause's chip: what it draws of the bar's clause, and the commands its
 * controls run.
 */
import type { QueryBar } from "@canonical/dataviews-core/bindings";
import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { RovingProvider } from "../../../../../../../common/index.js";
import { useDataViewsRoot } from "../../../../../hooks/index.js";
import DataViews from "../../../../../Provider.js";
import { useQueryBar } from "../../hooks/index.js";
import QueryBarChip from "./QueryBarChip.js";

/** The chip of one clause of a bar standing on a query. */
const mount = (query: string, id: string) => {
  const { provider } = createMachineProvider({ initialState: { query } });
  const bars: QueryBar[] = [];
  const Host = () => {
    const rootRef = useRef<HTMLDivElement>(null);
    const { machine } = useQueryBar(rootRef, useDataViewsRoot("Host"));
    bars.push(machine);
    return (
      <div ref={rootRef} data-testid="bar">
        <RovingProvider activeItem="entry">
          <QueryBarChip id={id} bar={machine} title="Mine" className="mine" />
        </RovingProvider>
      </div>
    );
  };
  render(
    <DataViews provider={provider}>
      <Host />
    </DataViews>,
  );
  return { bar: bars[0] as QueryBar, provider };
};

describe("QueryBarChip", () => {
  it("takes a caller's native props on its chip", () => {
    mount("status=running", "status__isAny__0");
    const chip = document.querySelector(".ds.query-chip");
    expect(chip).toHaveAttribute("title", "Mine");
    expect(chip).toHaveClass("mine");
  });

  it("shows its clause's parts, each editing its own", () => {
    const { bar } = mount("status=running", "status__isAny__0");
    expect(
      screen.getByRole("group", { name: "status is running" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "running" }));
    const entry = screen.getByRole("textbox", { name: "Value for status" });
    expect(entry).toHaveAttribute("data-control", "status__isAny__0:entry");
    fireEvent.change(entry, { target: { value: "fail" } });
    expect(entry).toHaveValue("fail");
    expect(bar.state.get().clauses[0]?.entry?.value).toBe("fail");
  });

  it("follows its clause, and shows nothing once it is gone", () => {
    const { provider } = mount("status=running&q=web", "search");
    expect(
      screen.getByRole("group", { name: "Search for web" }),
    ).toBeInTheDocument();
    act(() => {
      provider.store.query.setSearch("db");
    });
    expect(
      screen.getByRole("group", { name: "Search for db" }),
    ).toBeInTheDocument();
    act(() => {
      provider.store.query.clear(["search"]);
    });
    expect(screen.getByTestId("bar")).toBeEmptyDOMElement();
  });

  it("removes its clause", () => {
    const { provider } = mount("status=running", "status__isAny__0");
    fireEvent.click(
      screen.getByRole("button", { name: "Remove status is running" }),
    );
    expect(provider.store.query.state.get().slice.filter).toEqual([]);
  });

  it("asks for no focus where another clause takes its id", () => {
    const { bar } = mount("cores__gte=2&cores__gte__1=8", "cores__gte__0");
    const focused = vi.spyOn(bar, "focused");
    fireEvent.click(screen.getByRole("button", { name: /^Remove/ }));
    expect(bar.state.get().clauses.map(({ id }) => id)).toEqual([
      "cores__gte__0",
    ]);
    expect(focused).toHaveBeenCalledOnce();
    expect(bar.state.get().focus).toBeNull();
  });

  it("shows why its Entry's value cannot be read", () => {
    const { bar } = mount("cores__gte=2", "cores__gte__0");
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "x" } });
    act(() => {
      bar.press("cores__gte__0:entry", {
        key: "Enter",
        shift: false,
        modified: false,
        composing: false,
        caret: "end",
      });
    });
    expect(screen.getByRole("textbox")).toBeInvalid();
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(/Invalid:/);
  });

  it("shows a refused clause as text, its reason on the clear control", () => {
    mount("status=melted", "refused__status");
    expect(screen.queryByRole("group")).toBeNull();
    const [clear, ...others] = screen.getAllByRole("button");
    expect(others).toEqual([]);
    expect(clear).toHaveAccessibleDescription(/melted/);
    expect(document.querySelector(".ds.query-chip")).toHaveClass("error");
  });
});
