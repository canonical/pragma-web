/**
 * One machine for as long as its provider is: observed while mounted, given
 * new words and config without being built again, and never started by a
 * render alone.
 */

import type { Machine } from "@canonical/dataviews-core/bindings";
import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import useMachine from "./useMachine.js";

type Config = { readonly size: number };

const createHarness = () => {
  const { provider } = createMachineProvider();
  const stop = vi.fn();
  const observe = vi.fn(() => stop);
  const update = vi.fn<Machine<null, Config>["update"]>();
  const create = vi.fn(() => ({ observe, update }));
  const scope = {
    provider,
    messages: resolveMessages(),
    names: resolveLabels(provider.collection),
    announce: vi.fn(),
  };
  return { create, observe, scope, stop, update };
};

describe("useMachine", () => {
  it("creates the machine once, and observes it while mounted", () => {
    const { create, observe, scope, stop } = createHarness();
    const config = { size: 1 };
    const { rerender, result, unmount } = renderHook(() =>
      useMachine(create, scope, config),
    );
    const machine = result.current;
    rerender();
    expect(result.current).toBe(machine);
    expect(create).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalledTimes(1);
    unmount();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("hands new words and config to the same machine", () => {
    const { create, scope, update } = createHarness();
    const { rerender } = renderHook(
      ({ size, messages }) =>
        useMachine(create, { ...scope, messages }, { size }),
      { initialProps: { size: 1, messages: scope.messages } },
    );
    const messages = resolveMessages({ sortPanel: "Tri" });
    rerender({ size: 2, messages });
    expect(create).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenLastCalledWith({
      messages,
      names: scope.names,
      announcer: { announce: scope.announce },
      size: 2,
    });
  });

  it("creates another for another provider, and stops the first", () => {
    const { create, scope, stop } = createHarness();
    const config = { size: 1 };
    const { rerender, result } = renderHook(
      ({ provider }) => useMachine(create, { ...scope, provider }, config),
      { initialProps: { provider: scope.provider } },
    );
    const first = result.current;
    rerender({ provider: createMachineProvider().provider });
    expect(result.current).not.toBe(first);
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("leaves one observer after StrictMode's rehearsal", () => {
    const { create, observe, scope, stop } = createHarness();
    const config = { size: 1 };
    renderHook(() => useMachine(create, scope, config), {
      wrapper: StrictMode,
    });
    expect(observe.mock.calls.length - stop.mock.calls.length).toBe(1);
  });

  it("starts nothing on the server", () => {
    const { create, observe, scope, update } = createHarness();
    const config = { size: 1 };
    const Part = () => {
      useMachine(create, scope, config);
      return null;
    };
    renderToString(<Part />);
    expect(create).toHaveBeenCalledTimes(1);
    expect(observe).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});
