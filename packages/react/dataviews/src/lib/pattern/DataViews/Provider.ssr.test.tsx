/**
 * A server render of a root: the children read the provider's state through
 * the channel's server snapshot, and nothing observes — the source is never
 * asked for more than it holds, since observing happens in an effect the
 * server does not run.
 */

import { createMemoryNavigation } from "@canonical/dataviews-core";
import {
  buildMachine,
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useDataViewsValue } from "../../hooks/index.js";
import useDataViews from "./hooks/useDataViews.js";
import useFilterHandle from "./hooks/useFilterHandle.js";
import DataViews from "./Provider.js";

/** A consumer reading the scope, a value channel and a filter during SSR. */
const ScopeProbe = ({ onRead }: { onRead: () => void }) => {
  const scope = useDataViews(machines);
  const result = useDataViewsValue(scope.store.result.state);
  const cores = useFilterHandle(useDataViews(machines).filters.cores.gte);
  onRead();
  return (
    <>
      <span data-testid="status">{result.outcome.status}</span>
      <span data-testid="rows">{String(result.outcome.rows)}</span>
      <span data-testid="cores">{cores.feedback.status}</span>
    </>
  );
};

describe("DataViews SSR", () => {
  it("renders the page the source holds, and asks the source for nothing", () => {
    const { provider, source } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
    });
    const html = renderToString(
      <DataViews provider={provider}>
        <ScopeProbe onRead={() => {}} />
      </DataViews>,
    );
    expect(html).toContain('data-testid="status">ready<');
    expect(source.calls).toHaveLength(0);
    expect(provider.store.result.state.get().pendingRequestId).toBeNull();
  });

  it("renders the idle state over a source that holds nothing, and asks it for nothing", () => {
    const { provider, source } = createMachineProvider();
    const read = vi.fn();
    const html = renderToString(
      <DataViews provider={provider}>
        <ScopeProbe onRead={read} />
      </DataViews>,
    );
    expect(html).toContain('data-testid="status">idle<');
    expect(html).toContain('data-testid="rows">null<');
    expect(html).toContain('data-testid="cores">none<');
    // The hooks read their channels during the server render.
    expect(read).toHaveBeenCalled();
    // Nothing observed the provider, so nothing ran.
    expect(source.calls).toHaveLength(0);
    expect(provider.store.result.state.get().outcome.status).toBe("idle");
    expect(provider.store.result.state.get().pendingRequestId).toBeNull();
  });

  it("starts no port on the server: the location's query is read, never subscribed to or written", () => {
    const memory = createMemoryNavigation({ params: "status=failed" });
    const subscribe = vi.fn(memory.subscribe);
    const write = vi.fn(memory.navigate);
    const { provider, source } = createMachineProvider({
      rows: [],
      navigation: { ...memory, subscribe, navigate: write },
    });
    const html = renderToString(
      <DataViews provider={provider}>
        <ScopeProbe onRead={() => {}} />
      </DataViews>,
    );
    // The location's query renders, read when the provider was built; the
    // server observes nothing, so nothing was asked for it.
    expect(html).toContain('data-testid="status">ready<');
    expect(provider.store.query.state.get().slice.filter).toEqual([
      { field: "status", operator: "isAny", operands: ["failed"] },
    ]);
    expect(subscribe).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    expect(memory.read().toString()).toBe("status=failed");
    expect(source.calls).toHaveLength(0);
  });
});
