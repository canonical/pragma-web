import {
  createMachineProvider,
  type MachineProvider,
} from "@canonical/dataviews-core/testing";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import DataViews from "../Provider.js";
import usePartScope from "./usePartScope.js";

/** A wrapper for renderHook: one root, speaking its own words and names. */
const withRoot =
  (provider: MachineProvider) =>
  ({ children }: { readonly children: ReactNode }) => (
    <DataViews
      provider={provider}
      messages={{ pagination: "Root pages" }}
      labels={{ fields: { name: "Root name" } }}
    >
      {children}
    </DataViews>
  );

describe("usePartScope", () => {
  it("reads the enclosing root, words, names and announcer, when given no provider", () => {
    const { provider } = createMachineProvider();
    const { result } = renderHook(() => usePartScope("Part", {}), {
      wrapper: withRoot(provider),
    });
    expect(result.current.provider).toBe(provider);
    expect(result.current.messages.pagination).toBe("Root pages");
    expect(result.current.names.readFieldLabel("name")).toBe("Root name");
    expect(result.current.announcer).toBeUndefined();
  });

  it("is its own root over the provider it is given, inside a root too", () => {
    const { provider } = createMachineProvider();
    const { result } = renderHook(
      () =>
        usePartScope("Part", {
          provider,
          messages: { page: "Own page" },
          labels: { fields: { name: "Own name" } },
        }),
      { wrapper: withRoot(createMachineProvider().provider) },
    );
    expect(result.current.provider).toBe(provider);
    expect(result.current.messages.page).toBe("Own page");
    expect(result.current.messages.pagination).toBe("Pagination");
    expect(result.current.names.readFieldLabel("name")).toBe("Own name");
    expect(result.current.announcer).toBeDefined();
  });

  it("throws with neither a provider nor a root, naming the part", () => {
    expect(() => renderHook(() => usePartScope("Part", {}))).toThrow(
      "Part must be used inside a DataViews root, or given a provider",
    );
  });

  it("refuses a value that is not a provider", () => {
    expect(() =>
      renderHook(() =>
        usePartScope("Part", { provider: {} as MachineProvider }),
      ),
    ).toThrow("Part requires a provider created by createDataViewsProvider");
  });
});
