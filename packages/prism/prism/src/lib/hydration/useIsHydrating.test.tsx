import { renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import useIsHydrating from "./useIsHydrating.js";

function Probe() {
  return <p>{useIsHydrating() ? "hydrating" : "hydrated"}</p>;
}

describe("useIsHydrating", () => {
  it("is true on the server", () => {
    expect(renderToString(<Probe />)).toContain("hydrating");
  });

  it("is false once the browser has rendered", () => {
    const { result } = renderHook(() => useIsHydrating());

    expect(result.current).toBe(false);
  });
});
