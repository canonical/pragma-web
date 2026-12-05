import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import useProviderState from "./useProviderState.js";

describe("useProviderState", () => {
  it("keeps one registry across renders", () => {
    const { result, rerender } = renderHook(() => useProviderState());
    const registry = result.current;
    rerender();
    expect(result.current).toBe(registry);
    expect(registry.isLeader("user", "a")).toBe(false);
  });
});
