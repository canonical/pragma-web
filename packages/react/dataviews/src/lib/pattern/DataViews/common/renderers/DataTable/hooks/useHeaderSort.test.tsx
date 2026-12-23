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
    const before = provider.store.query.state.get().slice.sort;
    const announce = vi.fn();
    const arranged = {
      shown: [{ id: "name", header: "Name", sortable: true }],
    };
    const columns = { get: () => arranged, subscribe: () => () => {} };
    const { result } = renderHook(() =>
      useHeaderSort(
        {
          provider,
          messages: resolveMessages(),
          names: resolveLabels(provider.collection),
          announce,
        },
        columns,
      ),
    );
    const gone = { column: "gone", field: "status" };
    result.current.change({ kind: "cycle", ...gone, additive: true });
    result.current.change({ kind: "place", ...gone, direction: "desc" });
    result.current.change({ kind: "remove", ...gone });
    expect(provider.store.query.state.get().slice.sort).toBe(before);
    expect(result.current.refusal).toBeNull();
    expect(result.current.spellHref({ kind: "cycle", ...gone })).toBeNull();
    expect(announce).not.toHaveBeenCalled();
  });
});
