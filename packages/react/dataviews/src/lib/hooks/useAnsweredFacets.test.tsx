import { readProviderHost } from "@canonical/dataviews-core/bindings";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFacetedManual, deliverFacets } from "../../../testing/index.js";
import DataViews from "../pattern/DataViews/Provider.js";
import useAnsweredFacets from "./useAnsweredFacets.js";

const STATUS = {
  kind: "values",
  values: [{ value: "failed", count: { kind: "exact", value: 4 } }],
} as const;

/** The hook mounted in a root that observes a faceted manual provider. */
const mountAnswered = () => {
  const fixture = createFacetedManual();
  const hook = renderHook(() => useAnsweredFacets(fixture.provider), {
    wrapper: ({ children }) => (
      <DataViews provider={fixture.provider}>{children}</DataViews>
    ),
  });
  return { ...fixture, hook };
};

describe("useAnsweredFacets", () => {
  it("is null before the first page", () => {
    const { hook } = mountAnswered();
    expect(hook.result.current).toBeNull();
  });

  it("reads the facets answering the applied query", () => {
    const { source, hook } = mountAnswered();
    deliverFacets(source, { status: STATUS });
    expect(hook.result.current).toEqual({ status: STATUS });
  });

  it("is null while another query is pending", () => {
    const { provider, source, hook } = mountAnswered();
    deliverFacets(source, { status: STATUS });
    act(() => {
      readProviderHost(provider).setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      });
    });
    expect(hook.result.current).toBeNull();
  });

  it("is null while another search is pending", () => {
    const { provider, source, hook } = mountAnswered();
    deliverFacets(source, { status: STATUS });
    act(() => {
      provider.store.query.setSearch("alpha");
    });
    expect(hook.result.current).toBeNull();
  });

  it("keeps the facets while a re-sort is pending", () => {
    const { provider, source, hook } = mountAnswered();
    deliverFacets(source, { status: STATUS });
    act(() => {
      provider.store.query.setSort([{ field: "name", direction: "desc" }]);
    });
    expect(provider.store.answer.state.get().pendingRequestId).not.toBeNull();
    expect(hook.result.current).toEqual({ status: STATUS });
  });
});
