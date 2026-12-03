import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import Context from "../Context.js";
import createIconRegistry from "../createIconRegistry.js";
import useIconRegistry from "./useIconRegistry.js";

describe("useIconRegistry", () => {
  it("returns null outside a provider", () => {
    const { result } = renderHook(() => useIconRegistry());
    expect(result.current).toBeNull();
  });

  it("returns the registry of the enclosing provider", () => {
    const registry = createIconRegistry();
    const { result } = renderHook(() => useIconRegistry(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Context.Provider value={registry}>{children}</Context.Provider>
      ),
    });
    expect(result.current).toBe(registry);
  });
});
