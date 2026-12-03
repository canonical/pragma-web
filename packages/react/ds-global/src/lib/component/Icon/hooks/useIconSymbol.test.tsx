import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { IconProvider } from "../../../common/IconProvider/index.js";
import useIconSymbol from "./useIconSymbol.js";

describe("useIconSymbol", () => {
  it("names its own symbol and leads outside a provider", () => {
    const { result } = renderHook(() => useIconSymbol("user"));
    expect(result.current.symbolId).toMatch(/-user$/);
    expect(result.current.symbolId).not.toBe("ds-icon-user");
    expect(result.current.isLeader).toBe(true);
  });

  it("shares the provider's symbol inside one", () => {
    const { result } = renderHook(() => useIconSymbol("user"), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <IconProvider>{children}</IconProvider>
      ),
    });
    expect(result.current).toEqual({
      symbolId: "ds-icon-user",
      isLeader: true,
    });
  });
});
