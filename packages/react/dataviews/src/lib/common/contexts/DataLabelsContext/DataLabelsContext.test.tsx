import { resolveLabels } from "@canonical/dataviews-core/bindings";
import { machines } from "@canonical/dataviews-core/testing";
import { renderHook } from "@testing-library/react";
import { useContext } from "react";
import { describe, expect, it } from "vitest";
import DataLabelsContext from "./DataLabelsContext.js";

describe("DataLabelsContext", () => {
  it("names the data as itself where nothing installed it", () => {
    const { result } = renderHook(() => useContext(DataLabelsContext));
    expect(result.current.noun).toBeUndefined();
    expect(result.current.readFieldLabel("status")).toBe("status");
    expect(result.current.readOptionLabel("cores", 4)).toBe("4");
  });

  it("carries the installed names", () => {
    const names = resolveLabels(machines, { fields: { status: "State" } });
    const { result } = renderHook(() => useContext(DataLabelsContext), {
      wrapper: ({ children }) => (
        <DataLabelsContext value={names}>{children}</DataLabelsContext>
      ),
    });
    expect(result.current.readFieldLabel("status")).toBe("State");
  });
});
