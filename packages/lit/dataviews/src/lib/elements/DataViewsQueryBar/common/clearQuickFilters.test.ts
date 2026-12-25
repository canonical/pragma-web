import { createQuickFilters } from "@canonical/dataviews-core/bindings";
import { describe, expect, it } from "vitest";
import { createStoryProvider } from "../../../../../testing/index.js";
import createRootValue from "../../../common/context/createRootValue.js";
import clearQuickFilters from "./clearQuickFilters.js";

const setUp = (query: string) => {
  const provider = createStoryProvider({ query });
  const quick = createQuickFilters(createRootValue(provider, {}), {
    fields: ["cores", "status"],
  });
  return {
    query: provider.store.query,
    quick,
    readFilters: () => quick.state.get().filters,
    listApplied: () =>
      provider.store.query.state
        .get()
        .slice.filter.map(({ field, operator }) => `${field} ${operator}`),
  };
};

describe("clearQuickFilters", () => {
  it("removes every conjunct of the filters given, in one change, and no other", () => {
    const { query, quick, readFilters, listApplied } = setUp(
      "cores__gte=4&cores__lte=64&status=failed&status__isAny__1=running",
    );
    expect(listApplied()).toHaveLength(4);
    let changes = 0;
    const stop = query.state.subscribe(() => {
      changes += 1;
    });

    clearQuickFilters(query, quick, readFilters().slice(0, 1));
    expect(listApplied()).toEqual(["status isAny", "status isAny"]);
    expect(changes).toBe(1);

    clearQuickFilters(query, quick, readFilters());
    expect(listApplied()).toEqual([]);
    expect(changes).toBe(2);

    clearQuickFilters(query, quick, readFilters());
    expect(changes).toBe(2);
    stop();
  });

  it("drops what is typed and does not apply", () => {
    const { query, quick, readFilters } = setUp("");
    quick.type("cores:gte", "many");
    expect(JSON.stringify(readFilters())).toContain("many");

    clearQuickFilters(query, quick, readFilters());

    expect(JSON.stringify(readFilters())).not.toContain("many");
  });
});
