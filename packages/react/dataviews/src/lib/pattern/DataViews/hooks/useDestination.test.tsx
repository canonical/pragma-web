import type { DataViewsState } from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderInRoot } from "../../../../../testing/index.js";
import useDestination from "./useDestination.js";

/** The applied query, from the first page. */
const leadToFirstPage = ({ slice, window }: DataViewsState<object>) => ({
  slice,
  window: { ...window, page: 1, cursor: null },
});

/** The hook over a provider at the given location, counting its renders. */
const mountDestination = (params: string) => {
  const navigation = createRecordingNavigation({
    params,
    href: "/machines",
  }).navigation;
  return {
    navigation,
    ...renderInRoot(
      "useDestination test",
      (provider) => useDestination(provider, leadToFirstPage),
      { rows: [], navigation },
    ),
  };
};

describe("useDestination", () => {
  it("is null without a location", () => {
    const { hook } = renderInRoot(
      "useDestination test",
      (provider) => useDestination(provider, leadToFirstPage),
      { rows: [] },
    );
    expect(hook.result.current).toBeNull();
  });

  it("spells the destination with the location's other parameters", () => {
    const { hook } = mountDestination("tab=overview");
    expect(new URLSearchParams(hook.result.current ?? "").get("tab")).toBe(
      "overview",
    );
  });

  it("follows the applied state", () => {
    const { provider, hook } = mountDestination("");
    act(() => {
      readProviderHost(provider).setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      });
    });
    expect(new URLSearchParams(hook.result.current ?? "").get("status")).toBe(
      "failed",
    );
  });

  it("follows the location's other parameters", () => {
    const { navigation, hook } = mountDestination("tab=overview");
    act(() => {
      navigation.navigate(new URLSearchParams("tab=details"), {
        history: "replace",
      });
    });
    expect(new URLSearchParams(hook.result.current ?? "").get("tab")).toBe(
      "details",
    );
  });

  it("re-renders nothing for a publication that leaves it as it was", () => {
    const { provider, hook, readRenders } = mountDestination("");
    const before = readRenders();
    const spelled = hook.result.current;
    act(() => {
      provider.selection.toggle("m-1");
    });
    expect(hook.result.current).toBe(spelled);
    expect(readRenders()).toBe(before);
  });

  it("stops listening once unmounted", () => {
    const { navigation, hook } = mountDestination("tab=overview");
    const spelled = hook.result.current;
    hook.unmount();
    navigation.navigate(new URLSearchParams("tab=details"), {
      history: "replace",
    });
    expect(hook.result.current).toBe(spelled);
  });
});
