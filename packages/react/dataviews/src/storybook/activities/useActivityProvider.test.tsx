import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import createFailingActivitySource from "./createFailingActivitySource.js";
import { activityCollection } from "./fixtures.js";
import useActivityProvider from "./useActivityProvider.js";

describe("useActivityProvider", () => {
  it("builds one provider over the review log, once", () => {
    const { result, rerender } = renderHook(() => useActivityProvider());
    const first = result.current;
    expect(first.collection).toBe(activityCollection);
    rerender();
    expect(result.current).toBe(first);
  });

  it("takes the source a story names", () => {
    const { result } = renderHook(() =>
      useActivityProvider({ source: createFailingActivitySource }),
    );
    expect(result.current.collection).toBe(activityCollection);
  });
});
