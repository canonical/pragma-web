import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { useDataViewsRoot } from "../../../../hooks/index.js";
import DataViews from "../../../../Provider.js";
import type { DataViewsQueryBarProps } from "../types.js";
import useQueryBar from "./useQueryBar.js";

type Presets = DataViewsQueryBarProps["presets"];

const mount = (query: string, initialProps: Presets = undefined) => {
  const { provider } = createMachineProvider({ initialState: { query } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <DataViews provider={provider}>{children}</DataViews>
  );
  const rootRef = { current: document.createElement("div") };
  const readings: unknown[] = [];
  const view = renderHook(
    (presets: Presets) => {
      const reading = useQueryBar(rootRef, useDataViewsRoot("Host"), presets);
      readings.push(reading.view);
      return reading;
    },
    { wrapper, initialProps },
  );
  return { ...view, provider, readings };
};

describe("useQueryBar", () => {
  it("names each clause by its id, and renders nothing as one's words change", () => {
    const { result, provider, readings } = mount("status=running&q=web");
    expect(result.current.view.clauseIds).toEqual([
      "status__isAny__0",
      "search",
    ]);
    const before = readings.length;
    act(() => {
      provider.store.query.setSearch("db");
    });
    expect(readings).toHaveLength(before);
    act(() => {
      provider.store.query.setSearch("");
    });
    expect(result.current.view.clauseIds).toEqual(["status__isAny__0"]);
  });

  it("offers the presets it is given, and none once they go", () => {
    const presets: Presets = {
      cores: [
        {
          label: "Small",
          resolve: () => ({ operator: "lte", operands: [2] }),
        },
      ],
    };
    const { result, rerender } = mount("cores__gte=4", presets);
    const { machine } = result.current;
    act(() => {
      machine.edit("cores__gte__0:value");
      machine.arrive("cores__gte__0:entry");
    });
    expect(result.current.view.suggestions).toMatchObject({
      options: [{ label: "Small" }],
    });
    rerender(undefined);
    expect(result.current.view.suggestions).toEqual({ status: "closed" });
  });
});
