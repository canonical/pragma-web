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
  it("forces its own settings under those a forcing provider round it sets", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Provider force lazy={false}>
        {children}
      </Provider>
    );
    const { result } = renderHook(
      () => useProviderState({ force: true, reducedMotion: true, lazy: true }),
      { wrapper },
    );
    expect(result.current.forced).toEqual({ reducedMotion: true, lazy: false });
  });
  it("hands down whether a scene starts by itself, its own over the outer one's, and forces the outer one's when that forces it", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Provider force autoPlay={false}>
        {children}
      </Provider>
    );
    const { result } = renderHook(
      () => useProviderState({ force: true, autoPlay: true }),
      { wrapper },
    );
    expect(result.current.autoPlay).toBe(true);
    expect(result.current.forced.autoPlay).toBe(false);
    const { result: unforced } = renderHook(() => useProviderState(), {
      wrapper,
    });
    expect(unforced.current.autoPlay).toBe(false);
  });
  it("hands down what a figure shows, its own over the outer one's, and forces the outer one's when that forces it", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Provider force show={{ timeline: false }}>
        {children}
      </Provider>
    );
    const { result } = renderHook(
      () => useProviderState({ force: true, show: { caption: false } }),
      { wrapper },
    );
    expect(result.current.show).toEqual({ caption: false });
    expect(result.current.forced.show).toEqual({ timeline: false });
    const { result: unforced } = renderHook(() => useProviderState(), {
      wrapper,
    });
    expect(unforced.current.show).toEqual({ timeline: false });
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
