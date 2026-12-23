import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
} from "@canonical/dataviews-core/testing";
import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { declareMachineOrdering } from "../../../../../../../../testing/index.js";
import useHeaderSort from "./useHeaderSort.js";

describe("useHeaderSort", () => {
  it("changes nothing and says nothing for an action on a column no longer shown", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      capabilities: declareMachineOrdering(1),
    });
    const { slice, window } = provider.store.query.state.get();
    const before = slice.sort;
    const announce = vi.fn();
    const { result } = renderHook(() =>
      useHeaderSort(
        provider,
        [{ id: "name", header: "Name", sortable: true }],
        slice,
        window,
        resolveMessages(),
        resolveLabels(provider.collection),
        announce,
      ),
    );
    result.current.sortColumn("gone", true);
    result.current.placeColumn("gone", "desc");
    result.current.removeFromSort("gone");
    expect(provider.store.query.state.get().slice.sort).toBe(before);
    expect(result.current.readReason("gone")).toBeNull();
    expect(result.current.spellDestination("gone")).toBeNull();
    expect(announce).not.toHaveBeenCalled();
  });
});
