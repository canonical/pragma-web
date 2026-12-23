import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import Provider from "../Provider.js";
import useRovingItem from "./useRovingItem.js";

const wrapper = ({ children }: { children: ReactNode }) => (
  <Provider activeItem="a">{children}</Provider>
);

describe("useRovingItem", () => {
  it("returns nothing outside a roving context", () => {
    const { result } = renderHook(() => useRovingItem("a"));
    expect(result.current).toBeUndefined();
  });

  it("puts the control that holds the stop in the tab order, and no other", () => {
    const { result, rerender } = renderHook(({ id }) => useRovingItem(id), {
      wrapper,
      initialProps: { id: "a" },
    });
    expect(result.current).toEqual({ tabIndex: 0, "data-control": "a" });
    rerender({ id: "b" });
    expect(result.current).toEqual({ tabIndex: -1, "data-control": "b" });
  });
});
