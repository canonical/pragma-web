import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { REMOVE } from "../../testing/fixtures.js";
import Provider from "../Provider.js";
import useProviderState from "./useProviderState.js";

describe("useProviderState", () => {
  it("hands down nothing, forces nothing and tells nobody else outside a provider", () => {
    const onMotion = vi.fn();
    const { result } = renderHook(() => useProviderState({ onMotion }));
    expect(result.current).toMatchObject({ forced: {} });
    result.current.dispatch("one", REMOVE, null);
    expect(onMotion).toHaveBeenCalledWith("one", REMOVE, null);
  });
  it("forces its own settings, and those of a forcing provider round it that it leaves out", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Provider force lazy={false}>
        {children}
      </Provider>
    );
    const { result } = renderHook(
      () => useProviderState({ force: true, reducedMotion: true }),
      { wrapper },
    );
    expect(result.current.forced).toEqual({ reducedMotion: true, lazy: false });
  });
  it("keeps one way to tell it for as long as it is in the page", () => {
    const { result, rerender } = renderHook(
      ({ onMotion }) => useProviderState({ onMotion }),
      { initialProps: { onMotion: vi.fn() } },
    );
    const { dispatch } = result.current;
    rerender({ onMotion: vi.fn() });
    expect(result.current.dispatch).toBe(dispatch);
  });
});
