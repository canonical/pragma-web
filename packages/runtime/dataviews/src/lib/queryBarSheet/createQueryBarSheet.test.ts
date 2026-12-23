import { describe, expect, it, vi } from "vitest";
import buildCountedPage from "../../../testing/buildCountedPage.js";
import createSheetParts from "../../../testing/createSheetParts.js";
import { resolveMessages } from "../messages/index.js";
import type { Predicate } from "../query/index.js";

const STATUS: Predicate = {
  field: "status",
  operator: "isAny",
  operands: ["ready"],
};

/** The sheet at the step of the pools, "a" listed, and how to list others. */
const openPools = () => {
  const parts = createSheetParts("", { isManual: true });
  const answer = (...pools: readonly string[]): void => {
    parts.group.setSearch(pools.join());
    parts.manual
      .readLatest()
      .deliver({ status: "succeeded", page: buildCountedPage(1, pools) });
  };
  answer("a");
  parts.walkTo("pool", "is any of");
  return { ...parts, answer };
};

describe("createQueryBarSheet", () => {
  describe("what applies", () => {
    it("shows the bar's clauses and the count, and links until scripts run", () => {
      const { sheet, bar, read } = createSheetParts("status=ready&q=web", {
        isObserved: false,
      });
      expect(read().clauses).toBe(bar.state.get().clauses);
      expect(read().clearHref).toBe("/m?q=web&page=1&size=50");
      expect(read().resultsLabel).toBe("Show 2 results");
      expect(read().walk).toEqual({ step: "closed", id: "add-filter" });
      sheet.observe();
      expect(read().clearHref).toBeNull();
      expect(read().clauses.map(({ removeHref }) => removeHref)).toEqual([
        null,
        null,
      ]);
    });

    it("says no count while a result is awaited", () => {
      const { read, manual } = createSheetParts("", { isManual: true });
      expect(read().resultsLabel).toBe("Show results");
      manual.readLatest().deliver({
        status: "succeeded",
        page: buildCountedPage(1),
      });
      expect(read().resultsLabel).toBe("Show 1 result");
    });

    it("asks for the next chip after a removal, else the one before, else the filters", () => {
      const { sheet, read, said, listFilter } = createSheetParts(
        "status=ready&cores__gte=2&q=web",
      );
      const removals = read().clauses.map(({ id, removeId }) => ({
        id,
        removeId,
      }));
      const [first, second, third] = removals;
      if (!first || !second || !third) throw new Error("expected three chips");
      sheet.remove(first.id);
      expect(read().focus).toEqual({
        kind: "first",
        ids: [second.removeId, "sheet-filters"],
      });
      sheet.focused();
      expect(read().focus).toBeNull();
      sheet.remove(third.id);
      expect(read().focus).toMatchObject({
        ids: [second.removeId, "sheet-filters"],
      });
      sheet.remove(second.id);
      expect(read().focus).toMatchObject({ ids: [read().filtersId] });
      expect(listFilter()).toEqual([]);
      // Each removal says its own outcome, and not the results beside it.
      expect(said).toHaveLength(3);
      expect(said.every((text) => text.startsWith("Removed "))).toBe(true);
    });

    it("moves nothing where a removal or Clear all is refused", () => {
      const { sheet, read, said, listFilter } = createSheetParts(
        "status=ready",
        {
          refuse: (filter) => (filter.length === 0 ? "too many rows" : null),
        },
      );
      sheet.remove(read().clauses.at(0)?.id ?? "");
      sheet.clear();
      expect(read().focus).toBeNull();
      expect(listFilter()).toEqual(["status isAny ready"]);
      expect(said).toHaveLength(2);
      expect(said.at(1)).toContain("Too many rows");
    });

    it("clears the filters, and keeps the search", () => {
      const { sheet, read, said, group } =
        createSheetParts("status=ready&q=web");
      sheet.clear();
      expect(group.state.get().slice).toMatchObject({
        filter: [],
        search: "web",
      });
      expect(said).toEqual(["Cleared the filters. 2 items."]);
      expect(read().focus).toEqual({ kind: "first", ids: ["sheet-filters"] });
    });
  });

  describe("changes made inside it by another part", () => {
    it("says the results they bring while it is open, and none after", () => {
      const { sheet, group, said } = createSheetParts();
      group.addPredicate(STATUS);
      expect(said).toEqual(["Updated the results. 2 items."]);
      sheet.setOpen(false);
      group.clear(["filter"]);
      expect(said).toHaveLength(1);
    });

    it("says nothing of a page or of what nobody observed", () => {
      const { sheet, group, said, stop } = createSheetParts();
      group.navigateWindow({ size: 20 });
      stop();
      group.addPredicate(STATUS);
      sheet.observe();
      expect(said).toEqual([]);
    });

    it("says the last outcome alone, the bar's or its own", () => {
      const { bar, group, manual, said, read } = createSheetParts(
        "status=ready",
        {
          isManual: true,
        },
      );
      group.setPredicate({ field: "cores", operator: "gte", operands: [2] });
      bar.remove(read().clauses.at(-1)?.id ?? "");
      expect(said).toEqual([]);
      manual
        .readLatest()
        .deliver({ status: "succeeded", page: buildCountedPage(4) });
      expect(said).toEqual([expect.stringMatching(/^Removed .* 4 items\.$/)]);
    });

    it("waits for the count of its own outcome", () => {
      const { sheet, manual, said } = createSheetParts("status=ready", {
        isManual: true,
      });
      sheet.clear();
      expect(said).toEqual([]);
      manual
        .readLatest()
        .deliver({ status: "succeeded", page: buildCountedPage(4) });
      expect(said).toEqual(["Cleared the filters. 4 items."]);
    });

    it("drops its words as it leaves, though its bar is still observed", () => {
      const { bar, sheet, manual, said, stop } = createSheetParts(
        "status=ready",
        { isManual: true },
      );
      bar.observe();
      sheet.clear();
      stop();
      manual
        .readLatest()
        .deliver({ status: "succeeded", page: buildCountedPage(4) });
      expect(said).toEqual([]);
    });

    it("drops what still waits for its count as the last observer leaves", () => {
      const { sheet, manual, said, stop } = createSheetParts("status=ready", {
        isManual: true,
      });
      sheet.clear();
      stop();
      sheet.observe();
      manual
        .readLatest()
        .deliver({ status: "succeeded", page: buildCountedPage(4) });
      expect(said).toEqual([]);
    });
  });

  describe("observed again", () => {
    it("holds the query as it stands: a page change says nothing", () => {
      const { sheet, group, said, stop } = createSheetParts();
      stop();
      group.addPredicate(STATUS);
      sheet.observe();
      group.navigateWindow({ size: 20 });
      expect(said).toEqual([]);
    });

    it("asks for no focus it asked for before", () => {
      const { sheet, read, stop } = createSheetParts();
      sheet.startWalk();
      stop();
      sheet.observe();
      expect(read().walk.step).toBe("field");
      expect(read().focus).toBeNull();
    });

    it("takes no focus into the list as its options change", () => {
      const { sheet, read, readList, stop, answer } = openPools();
      stop();
      sheet.observe();
      answer("b");
      expect(readList().tabStop).toBe("add-filter:value:b");
      expect(read().focus).toBeNull();
    });

    it("rests on an option there is, where others came meanwhile", () => {
      const { sheet, readList, stop, answer } = openPools();
      stop();
      answer("b");
      sheet.observe();
      expect(readList().tabStop).toBe("add-filter:value:b");
    });
  });

  it("speaks with the words and the announcer it is handed", () => {
    const { sheet, said } = createSheetParts();
    const announce = vi.fn();
    sheet.update({
      announcer: { announce },
      messages: resolveMessages({ chooseField: "Pick one" }),
    });
    sheet.startWalk();
    expect(announce).toHaveBeenCalledWith("Pick one");
    expect(said).toEqual([]);
  });
});
