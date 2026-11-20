import { describe, expect, it } from "vitest";
import {
  DIRECTIONS,
  DEFAULT_MESSAGES as m,
  NOT_DONE,
  OPERATORS_SHOWN,
  OPERATORS_SPOKEN,
  PENDING,
  STILL_APPLIES,
} from "./constants.js";

const buildExact = (value: number) => ({ kind: "exact", value }) as const;
const buildAtLeast = (value: number) => ({ kind: "at-least", value }) as const;
const unknown = { kind: "unknown" } as const;

/** A noun the record messages name machines by. */
const MACHINE = { singular: "machine", plural: "machines" } as const;

describe("constants", () => {
  describe("DEFAULT_MESSAGES", () => {
    it("words an ordering from terms already worded", () => {
      expect(m.sortApplied(["Name, descending"])).toBe(
        "Sorted by Name, descending.",
      );
    });

    it("ends each status with a full stop, and a blank reason plainly", () => {
      expect(m.statusRefreshFailed({ reason: " . " })).toBe(
        "These items could not be refreshed.",
      );
      expect(m.statusStale({ reason: "" })).toBe(
        "These items do not match the current query.",
      );
    });

    it("words the table's status row", () => {
      expect(m.statusPending).toBe("Loading…");
      expect(m.statusFailed({ reason: "timeout" })).toBe(
        "These items could not be loaded: timeout.",
      );
      expect(m.statusRefreshFailed({ reason: "timeout" })).toBe(
        "These items could not be refreshed: timeout.",
      );
      expect(m.statusStale({ reason: "offline" })).toBe(
        "These items do not match the current query: offline.",
      );
      expect(m.statusNoResults({})).toBe("No items match this query.");
      expect(m.statusNoResults({ noun: MACHINE })).toBe(
        "No machines match this query.",
      );
      expect(m.statusFailed({ reason: "timeout", noun: MACHINE })).toBe(
        "These machines could not be loaded: timeout.",
      );
      expect(m.statusNoData).toBe("There is nothing here yet.");
      expect(m.statusNoAccess({})).toBe(
        "You do not have permission to see these items.",
      );
      expect(m.statusNoAccess({ noun: MACHINE })).toBe(
        "You do not have permission to see these machines.",
      );
      expect(m.statusRefused('"melted" is not an option')).toBe(
        'This link could not be followed: "melted" is not an option.',
      );
      expect(m.statusRefused(" . ")).toBe("This link could not be followed.");
    });

    it("words a followed link's refused clauses as a list of them", () => {
      expect(m.linkRefusals).toBe("Not applied from the link");
      expect(
        m.clauseRefused({
          name: "Status",
          reason: '"melted" is not an option.',
        }),
      ).toBe('Status: "melted" is not an option.');
      expect(m.grouping).toBe("Grouping");
    });

    it("words a scoped field's cell and heading", () => {
      expect(m.cellNotApplicable).toBe("Not applicable");
      expect(m.columnAppliesTo({ types: ["vm"] })).toBe("Applies to vm");
      expect(m.columnAppliesTo({ types: ["container", "vm"] })).toBe(
        "Applies to container, vm",
      );
    });

    it("words the table's selection and resize controls, with the width's plural", () => {
      expect(m.selectAllRows({})).toBe("Select all displayed items");
      expect(m.selectAllRows({ noun: MACHINE })).toBe(
        "Select all displayed machines",
      );
      expect(m.selectRow("alder")).toBe("Select alder");
      expect(m.columnWidth(1)).toBe("1 pixel");
      expect(m.columnWidth(120)).toBe("120 pixels");
      expect(m.columnEndPlacement("Name")).toBe(
        "Click or tap in the header row where the Name column should end. Press the edge again or Escape to cancel.",
      );
    });

    it("words a sort's precedence with an English ordinal once there are two terms", () => {
      expect(
        m.sortPrecedence({ direction: "asc", position: 1, total: 1 }),
      ).toBe("ascending");
      expect(
        m.sortPrecedence({ direction: "desc", position: 2, total: 3 }),
      ).toBe("descending, 2nd of 3");
      expect(
        m.sortPrecedence({ direction: "asc", position: 11, total: 12 }),
      ).toBe("ascending, 11th of 12");
    });

    it("words a refused sort with one full stop, whatever the source ended with", () => {
      expect(m.sortRefused(["this source orders by at most 1 term"])).toBe(
        "Sort unchanged: this source orders by at most 1 term.",
      );
      expect(m.sortRefused(["this source orders by at most 1 term."])).toBe(
        "Sort unchanged: this source orders by at most 1 term.",
      );
    });

    it("says a sort is unchanged where the source gave no reason worth saying", () => {
      expect(m.sortRefused([])).toBe("Sort unchanged.");
      expect(m.sortRefused(["  ", "."])).toBe("Sort unchanged.");
    });

    it("drops a blank reason rather than writing a bare stop", () => {
      expect(
        m.filterRefused({ reasons: ["", "not a number"], retained: false }),
      ).toBe("Not a number.");
      expect(m.filterRefused({ reasons: [" "], retained: false })).toBe("");
      const retained = m.filterRefused({ reasons: ["  "], retained: true });
      expect(retained.startsWith(" ")).toBe(false);
      expect(retained).not.toContain("..");
    });

    it("words every reason a source refused an ordering for", () => {
      expect(m.sortRefused(["no such field", "at most 1 term"])).toBe(
        "Sort unchanged: no such field; at most 1 term.",
      );
    });

    it("runs a status on from its reason, stripped of the stop it came with", () => {
      expect(m.statusFailed({ reason: "timeout." })).toBe(
        "These items could not be loaded: timeout.",
      );
      expect(m.statusRefreshFailed({ reason: "timeout." })).toBe(
        "These items could not be refreshed: timeout.",
      );
      expect(m.statusStale({ reason: "offline." })).toBe(
        "These items do not match the current query: offline.",
      );
    });

    it("words an ordering, the reader's and the source's", () => {
      const terms = [
        m.sortTerm({ name: "Name", direction: "asc" }),
        m.sortTerm({ name: "Cores", direction: "desc" }),
      ];
      expect(m.sortApplied(terms)).toBe(
        "Sorted by Name, ascending; then Cores, descending.",
      );
      expect(m.sortDefaulted(terms)).toBe(
        "Sorted by the source's own order: Name, ascending; Cores, descending.",
      );
      expect(m.sortAbsent).toBe("Not sorted: the source documents no order.");
      expect(m.sortTerm({ name: "name", direction: "desc" })).toBe(
        "name, descending",
      );
    });

    it("words a column's header menu and the table's settings menu", () => {
      expect(m.columnOptions("Status")).toBe("Column options for Status");
      expect([
        m.sortAscending,
        m.sortDescending,
        m.removeFromSort,
        m.hideColumn,
        m.moveColumnLeft,
        m.moveColumnRight,
      ]).toEqual([
        "Sort ascending",
        "Sort descending",
        "Remove from sort",
        "Hide column",
        "Move column left",
        "Move column right",
      ]);
      expect(m.tableSettings).toBe("Table settings");
      expect(m.hideNamedColumn("Status")).toBe("Hide Status");
      expect(m.showNamedColumn("Status")).toBe("Show Status");
      expect(m.moveNamedColumnLeft("Status")).toBe("Move Status left");
      expect(m.moveNamedColumnRight("Status")).toBe("Move Status right");
      expect(m.columnAlwaysShown("Name")).toBe("Name is always shown");
      expect(m.resetTableSettings).toBe("Reset table settings");
      expect(m.columnsPending).toBe(
        "Columns can change once the linked view has loaded.",
      );
    });

    it("words what a change to the columns announces, with its place", () => {
      expect(m.columnHidden("Status")).toBe("Status hidden");
      expect(m.columnShown({ name: "Status", position: 2, total: 3 })).toBe(
        "Status shown, position 2 of 3",
      );
      expect(m.columnMoved({ name: "Status", position: 1, total: 3 })).toBe(
        "Status moved to position 1 of 3",
      );
      expect(m.tableSettingsReset).toBe("Table settings reset");
    });

    it("words the sort panel's controls", () => {
      expect([
        m.sortPanel,
        m.moveSortTermUp,
        m.moveSortTermDown,
        m.reverseSortTerm,
        m.removeSortTerm,
      ]).toEqual(["Sort", "Move up", "Move down", "Reverse", "Remove"]);
    });

    it("words the filters' controls and hints", () => {
      expect([m.filters, m.moreFilters, m.submitFilters]).toEqual([
        "Filters",
        "More filters",
        "Apply filters",
      ]);
      expect(m.filterFrom("Cores")).toBe("Cores from");
      expect(m.filterTo("Cores")).toBe("Cores to");
      expect(m.filterLowest("2")).toBe("Lowest: 2");
      // Each operator's control reads by the field's label and the words
      // the operator is spoken by.
      expect(
        m.operatorPhrase({ operator: "isAny", operands: [], label: "Status" }),
      ).toBe("Status is any of");
      expect(
        m.operatorPhrase({ operator: "isNot", operands: [], label: "Name" }),
      ).toBe("Name is not");
      expect(
        m.operatorPhrase({
          operator: "isSet",
          operands: [false],
          label: "Owner",
        }),
      ).toBe("Owner has no value");
      expect(m.filterHighest("64")).toBe("Highest: 64");
      expect(m.clearFilter("Cores from")).toBe("Clear Cores from");
      expect(m.matchAnyInstead).toBe("Match any of these instead");
      expect(m.matchNoneInstead).toBe("Match none of these instead");
      expect(m.facetCount(buildExact(12))).toBe("12");
      expect(m.facetCount(buildAtLeast(1000))).toBe("at least 1,000");
      expect(
        m.filterAlso({
          phrase: "Tags is any of",
          values: ["ex-gpu", "ex-nvme"],
        }),
      ).toBe("Tags is any of ex-gpu, ex-nvme");
      expect(m.filterMatch("Name")).toBe("How Name matches");
      expect(m.filterInUnit({ name: "Memory from", symbol: "MiB" })).toBe(
        "Memory from (MiB)",
      );
      expect([m.presenceAny, m.presenceSet, m.presenceUnset]).toEqual([
        "Any",
        "Has a value",
        "Has no value",
      ]);
    });

    it("words why a filter edit did not apply, and whether the earlier restriction stands", () => {
      expect(m.filterIncomplete(false)).toBe(
        "Enter a value to apply this restriction.",
      );
      expect(m.filterIncomplete(true)).toBe(
        "Enter a value to change this restriction. The previous restriction still applies.",
      );
      // One message for every refusal, whether the schema gave one reason or
      // the source gave several.
      expect(
        m.filterRefused({ reasons: ["not a number"], retained: false }),
      ).toBe("Not a number.");
      expect(
        m.filterRefused({ reasons: ["not a number"], retained: true }),
      ).toBe("Not a number. The previous restriction still applies.");
      expect(
        m.filterRefused({
          reasons: ["no bounds here", "no ranges"],
          retained: false,
        }),
      ).toBe("No bounds here. No ranges.");
    });

    it("words the search", () => {
      expect([m.search, m.submitSearch]).toEqual(["Search", "Search"]);
    });

    it("words the pagination bar, by the records' noun, with no colon in a name", () => {
      expect(m.rowsPerPage({ noun: MACHINE })).toBe("Machines per page");
      expect([
        m.pagination,
        m.rowsPerPage({}),
        m.submitPageSize,
        m.page,
        m.submitPage,
        m.goToFirstPage,
        m.goToPreviousPage,
        m.goToNextPage,
        m.goToLastPage,
      ]).toEqual([
        "Pagination",
        "Items per page",
        "Apply page size",
        "Page",
        "Go to page",
        "First page",
        "Previous page",
        "Next page",
        "Last page",
      ]);
      expect(m.pageCount(1)).toBe("of 1 page");
      expect(m.pageCount(4)).toBe("of 4 pages");
    });

    it("words which records are on screen, as exactly as the source counts them", () => {
      expect(
        m.rowsShown({
          first: 6,
          shown: 5,
          total: buildExact(12),
          noun: MACHINE,
        }),
      ).toBe("Showing 6–10 out of 12 machines");
      expect(
        m.rowsShown({
          first: 6,
          shown: 1,
          total: buildExact(6),
          noun: MACHINE,
        }),
      ).toBe("Showing machine 6 out of 6");
      expect(m.rowsShown({ first: 6, shown: 5, total: buildExact(12) })).toBe(
        "Showing 6–10 out of 12 items",
      );
      expect(m.rowsShown({ first: 1, shown: 0, total: buildExact(0) })).toBe(
        "Showing 0 out of 0 items",
      );
      expect(m.rowsShown({ first: 6, shown: 1, total: buildExact(6) })).toBe(
        "Showing item 6 out of 6",
      );
      expect(
        m.rowsShown({ first: 1, shown: 5, total: buildAtLeast(100) }),
      ).toBe("Showing 1–5 out of at least 100 items");
      expect(m.rowsShown({ first: 3, shown: 1, total: buildAtLeast(3) })).toBe(
        "Showing item 3 out of at least 3",
      );
      expect(m.rowsShown({ first: 1, shown: 5, total: unknown })).toBe(
        "Showing 1–5 items",
      );
      expect(m.rowsShown({ first: 2, shown: 1, total: unknown })).toBe(
        "Showing item 2",
      );
      expect(m.rowsShown({ first: 1, shown: 1, total: buildExact(1) })).toBe(
        "Showing item 1 out of 1",
      );
    });

    it("groups a large count as English writes it", () => {
      expect(
        m.rowsShown({ first: 1, shown: 50, total: buildExact(12345) }),
      ).toBe("Showing 1–50 out of 12,345 items");
      expect(m.pageCount(1200)).toBe("of 1,200 pages");
      expect(m.rowsSelected({ count: 2500 })).toBe("2,500 items selected");
      expect(m.columnWidth(1024)).toBe("1,024 pixels");
    });

    it("words the saved views' controls and notices", () => {
      expect([
        m.savedViews,
        m.viewsUnscripted,
        m.view,
        m.viewNone,
        m.viewModified,
        m.saveView,
        m.overwriteView,
        m.revertView,
        m.discardViewChanges,
        m.saveViewAs,
        m.renameView,
        m.deleteView,
        m.refreshViews,
        m.saveAsForm,
        m.submitSaveAs,
        m.submitRename,
        m.viewName,
        m.cancel,
        m.submitDelete,
        m.viewsPending,
      ]).toEqual([
        "Saved views",
        "Saved views need JavaScript. A link to a query still works.",
        "View",
        "No saved view",
        "Modified",
        "Save",
        "Overwrite",
        "Revert",
        "Discard changes",
        "Save as…",
        "Rename…",
        "Delete…",
        "Try again",
        "Save as a new view",
        "Save view",
        "Rename",
        "Name",
        "Cancel",
        "Delete view",
        "Loading saved views…",
      ]);
      expect(m.renameForm("Busy")).toBe('Rename "Busy"');
      expect(m.deleteForm("Busy")).toBe(
        'Delete "Busy"? This cannot be undone.',
      );
      expect(m.viewsUnavailable("blocked")).toBe(
        "Saved views are unavailable: blocked.",
      );
      expect(m.viewsUnreadable(1)).toBe("1 saved view cannot be read.");
      expect(m.viewsUnreadable(2)).toBe("2 saved views cannot be read.");
      expect(m.presentationUnsaved("quota")).toBe(
        "The arrangement is not being saved: quota.",
      );
      expect(m.viewNameRefused("name is taken")).toBe("Name is taken.");
    });

    it("ends a reason with one full stop, whatever the store ended it with", () => {
      expect(m.viewsUnavailable("blocked.")).toBe(
        "Saved views are unavailable: blocked.",
      );
      expect(m.presentationUnsaved("quota.")).toBe(
        "The arrangement is not being saved: quota.",
      );
      expect(m.viewFailed({ command: "save", reason: "quota exceeded." })).toBe(
        "Not saved: quota exceeded.",
      );
      expect(m.viewUnreadable({ command: "open", reason: "bad json." })).toBe(
        "Not opened: the stored view cannot be read (bad json).",
      );
      expect(m.viewNameRefused("name is taken.")).toBe("Name is taken.");
      expect(m.viewRefused({ name: "Busy", reasons: ["no field."] })).toBe(
        'Not opened: "Busy" asks for what this collection cannot show — no field. The query is unchanged.',
      );
    });

    it("words every saved-view command's progress and outcome", () => {
      expect(
        (["open", "save", "save-as", "rename", "remove"] as const).map(
          m.viewPending,
        ),
      ).toEqual([
        "Opening the view…",
        "Saving…",
        "Saving…",
        "Renaming…",
        "Deleting…",
      ]);
      expect(m.viewOpened("Busy")).toBe('Opened "Busy".');
      expect(m.viewSaved("Busy")).toBe('Saved "Busy".');
      expect(m.viewRenamed("Idle")).toBe('Renamed to "Idle".');
      expect(m.viewDeleted).toBe("View deleted.");
      expect(
        m.viewRefused({ name: "Busy", reasons: ["no field", "no operator"] }),
      ).toBe(
        'Not opened: "Busy" asks for what this collection cannot show — no field; no operator. The query is unchanged.',
      );
      expect(m.viewConflicted({ command: "save", name: "Busy" })).toBe(
        'Not saved: "Busy" was changed elsewhere. Overwrite it, save your changes as a new view, or discard them.',
      );
      expect(m.viewConflicted({ command: "save-as", name: "" })).toBe(
        "Not saved: a different view is stored under the same identity. Try again.",
      );
      expect(m.viewConflicted({ command: "rename", name: "Busy" })).toBe(
        'Not renamed: "Busy" was changed elsewhere. Its latest version is open; try again.',
      );
      expect(m.viewMissing("remove")).toBe(
        "Not deleted: the view no longer exists.",
      );
      expect(m.viewUnreadable({ command: "open", reason: "bad json" })).toBe(
        "Not opened: the stored view cannot be read (bad json).",
      );
      expect(m.viewFailed({ command: "save", reason: "quota" })).toBe(
        "Not saved: quota.",
      );
    });

    it("words a chart's own status, never its rows", () => {
      expect(m.chartPending).toBe("Loading…");
      expect(m.chartFailed({ reason: "offline." })).toBe(
        "This chart could not be loaded: offline.",
      );
      expect(m.chartFailed({ reason: " " })).toBe(
        "This chart could not be loaded.",
      );
      expect(m.chartRefreshFailed({ reason: "offline" })).toBe(
        "This chart could not be refreshed: offline.",
      );
    });

    it("words the facet charts, naming each drawing by its caption", () => {
      expect(m.facetCountsAbsent).toBe(
        "The source answered no counts for this field.",
      );
      expect(m.facetRangeAbsent).toBe(
        "The source answered no range for this field.",
      );
      expect(m.facetValuesNone).toBe("No matching record holds a value.");
      expect(m.barChartSummary("Machines by status")).toBe(
        "Machines by status: a bar chart of how many records hold each value",
      );
      expect(m.rangeChartSummary({ label: "Cores", min: 3, max: 12 })).toBe(
        "Cores: a range chart from 3 to 12",
      );
      expect(m.chartTable("Cores")).toBe("Cores, as a table");
      expect([
        m.chartValue,
        m.chartCount,
        m.countUnknown,
        m.chartLowest,
        m.chartHighest,
      ]).toEqual(["Value", "Count", "Not counted", "Lowest", "Highest"]);
    });

    it("words the renderer switch", () => {
      expect(m.renderer).toBe("Show as");
    });

    it("names the chart and the table a switch offers", () => {
      expect([m.chartRenderer, m.tableRenderer]).toEqual(["Chart", "Table"]);
    });

    it("words the action bar, counting the records by their noun", () => {
      expect(m.actionBar).toBe("Selection actions");
      expect(m.rowsSelected({ count: 3 })).toBe("3 items selected");
      expect(m.rowsSelected({ count: 1, noun: MACHINE })).toBe(
        "1 machine selected",
      );
      expect(m.clearSelection({ count: 1 })).toBe("Deselect 1 item");
      expect(m.clearSelection({ count: 3 })).toBe("Deselect 3 items");
      expect(m.clearSelection({ count: 3, noun: MACHINE })).toBe(
        "Deselect 3 machines",
      );
      expect(
        m.clearSelection({
          count: 3,
          noun: {
            ...MACHINE,
            counted: (n) => (n === 3 ? "machine-trio" : "machines"),
          },
        }),
      ).toBe("Deselect 3 machine-trio");
    });
  });

  describe("DIRECTIONS", () => {
    it("reads each direction as English words it", () => {
      expect(DIRECTIONS).toEqual({ asc: "ascending", desc: "descending" });
    });
  });

  describe("NOT_DONE and PENDING", () => {
    it("say what each saved-view command did not do, or is doing", () => {
      expect(NOT_DONE.remove).toBe("Not deleted");
      expect(PENDING["save-as"]).toBe("Saving…");
      expect(Object.keys(NOT_DONE)).toEqual(Object.keys(PENDING));
    });
  });

  describe("STILL_APPLIES", () => {
    it("says the earlier restriction stands", () => {
      expect(STILL_APPLIES).toBe("The previous restriction still applies.");
    });
  });

  it("shows each operator as its symbol, or its words where it has none", () => {
    expect(m.operatorShown({ operator: "isAny", operands: ["ready"] })).toBe(
      ":",
    );
    expect(m.operatorShown({ operator: "is", operands: ["web"] })).toBe(":");
    expect(m.operatorShown({ operator: "isNone", operands: ["ready"] })).toBe(
      "≠",
    );
    expect(m.operatorShown({ operator: "isNot", operands: ["web"] })).toBe("≠");
    expect(m.operatorShown({ operator: "contains", operands: ["web"] })).toBe(
      "contains",
    );
    expect(
      m.operatorShown({ operator: "notContains", operands: ["web"] }),
    ).toBe("does not contain");
    expect(m.operatorShown({ operator: "startsWith", operands: ["web"] })).toBe(
      "starts with",
    );
    expect(m.operatorShown({ operator: "endsWith", operands: ["web"] })).toBe(
      "ends with",
    );
    expect(m.operatorShown({ operator: "gte", operands: [1] })).toBe("≥");
    expect(m.operatorShown({ operator: "lte", operands: [1] })).toBe("≤");
    expect(m.operatorShown({ operator: "isSet", operands: [true] })).toBe(
      "has a value",
    );
    expect(m.operatorShown({ operator: "isSet", operands: [false] })).toBe(
      "has no value",
    );
    expect(Object.keys(OPERATORS_SHOWN)).toEqual(Object.keys(OPERATORS_SPOKEN));
    // An operator shown in words is shown in the words it is spoken by.
    for (const [operator, show] of Object.entries(OPERATORS_SHOWN)) {
      for (const operands of [[true], [false], ["a"]]) {
        const shown = show(operands);
        if (/\p{L}/u.test(shown)) {
          expect(
            OPERATORS_SPOKEN[operator as keyof typeof OPERATORS_SPOKEN](
              operands,
            ),
          ).toContain(shown);
        }
      }
    }
  });

  it("speaks each operator by its operands", () => {
    expect(m.operatorPhrase({ operator: "isAny", operands: ["ready"] })).toBe(
      "is",
    );
    expect(
      m.operatorPhrase({ operator: "isAny", operands: ["ready", "deployed"] }),
    ).toBe("is any of");
    expect(m.operatorPhrase({ operator: "isAny", operands: [] })).toBe(
      "is any of",
    );
    expect(m.operatorPhrase({ operator: "is", operands: ["web"] })).toBe("is");
    expect(m.operatorPhrase({ operator: "isNone", operands: ["ready"] })).toBe(
      "is none of",
    );
    expect(m.operatorPhrase({ operator: "isNot", operands: ["web"] })).toBe(
      "is not",
    );
    expect(m.operatorPhrase({ operator: "contains", operands: ["web"] })).toBe(
      "contains",
    );
    expect(
      m.operatorPhrase({ operator: "notContains", operands: ["web"] }),
    ).toBe("does not contain");
    expect(
      m.operatorPhrase({ operator: "startsWith", operands: ["web"] }),
    ).toBe("starts with");
    expect(m.operatorPhrase({ operator: "endsWith", operands: ["web"] })).toBe(
      "ends with",
    );
    expect(m.operatorPhrase({ operator: "gte", operands: [1] })).toBe(
      "at least",
    );
    expect(m.operatorPhrase({ operator: "lte", operands: [1] })).toBe(
      "at most",
    );
    expect(m.operatorPhrase({ operator: "isSet", operands: [true] })).toBe(
      "has a value",
    );
    expect(m.operatorPhrase({ operator: "isSet", operands: [] })).toBe(
      "has a value",
    );
    expect(m.operatorPhrase({ operator: "isSet", operands: [false] })).toBe(
      "has no value",
    );
  });

  it("words the query bar, its clauses and what its commits did", () => {
    const noun = { singular: "machine", plural: "machines" };
    expect(m.queryBar({ noun })).toBe("Filter machines");
    expect(m.queryBar({})).toBe("Filter items");
    expect(m.queryCleared({ count: buildExact(1) })).toBe(
      "Cleared the filters and the search. 1 item.",
    );
    expect(m.queryBarDescription).toBe(
      "Left and Right to move between filters, Enter to edit, Backspace or Delete to remove",
    );
    expect(m.queryBarPlaceholder).toBe("Search or filter");
    expect(m.appliedFilters).toBe("Applied filters");
    expect(m.clearFiltersAndSearch).toBe("Clear filters and search");
    expect(m.queryCleared({ count: buildExact(60), noun })).toBe(
      "Cleared the filters and the search. 60 machines.",
    );
    // A noun with a form of its own after a count takes it.
    expect(
      m.recordCount({
        count: buildExact(3),
        noun: { ...noun, counted: (n) => `machine×${n}` },
      }),
    ).toBe("3 machine×3");
    expect(
      m.queryClause({
        phrase: "status is any of",
        values: ["ready", "deployed"],
      }),
    ).toBe("status is any of ready, deployed");
    expect(m.queryClause({ phrase: "owner has a value", values: [] })).toBe(
      "owner has a value",
    );
    expect(m.clauseBound({ label: "memory", bound: "lower" })).toBe(
      "Lower bound for memory",
    );
    expect(m.clauseBound({ label: "memory", bound: "upper" })).toBe(
      "Upper bound for memory",
    );
    expect(
      m.rangeClause({
        lower: "memory at least 8 GiB",
        upper: "at most 64 GiB",
      }),
    ).toBe("memory at least 8 GiB and at most 64 GiB");
    expect(m.filtersDisclosure({ applied: 0 })).toBe("Filters");
    expect(m.filtersDisclosure({ applied: 1200 })).toBe("Filters (1,200)");
    expect(m.queryContradiction({ label: "memory" })).toBe(
      "The memory filters cannot all hold, so nothing matches.",
    );
    expect(m.mergeClauses({ label: "memory" })).toBe(
      "Merge the memory filters",
    );
    expect(
      m.clausesMerged({ label: "memory", count: buildExact(4), noun }),
    ).toBe("Merged the memory filters. 4 machines.");
    expect(m.searchClause("ex web")).toBe("Search for ex web");
    expect(m.removeClause("status is ready")).toBe("Remove status is ready");
    expect(m.hiddenChips(3)).toBe("+3 more");
    expect(m.loadingSuggestions).toBe("Loading suggestions");
    expect(m.noSuggestions).toBe("No matches");
    expect(m.clauseField).toBe("Field");
    expect(m.clauseOperator("status")).toBe("Operator for status");
    expect(m.clauseValue("status")).toBe("Value for status");
    expect(m.recordCount({ count: buildExact(1), noun })).toBe("1 machine");
    expect(m.recordCount({ count: buildAtLeast(1000), noun })).toBe(
      "at least 1,000 machines",
    );
    expect(
      m.clauseAdded({ clause: "status is ready", count: buildExact(12), noun }),
    ).toBe("Added status is ready. 12 machines.");
    expect(
      m.clauseChanged({ clause: "status is ready", count: unknown, noun }),
    ).toBe("Changed to status is ready.");
    expect(
      m.clauseRemoved({
        clause: "status is ready",
        count: buildAtLeast(2),
        noun,
      }),
    ).toBe("Removed status is ready. At least 2 machines.");
    expect(m.readAsAtLeast).toBe("Read as at least");
    expect(m.readAsAtMost).toBe("Read as at most");
    expect(m.valuePicked("status is any of ready, deployed")).toBe(
      "status is any of ready, deployed. Enter again to apply it.",
    );
    expect(m.multipleValuesHint).toBe(
      "Enter adds a value; Enter again applies them",
    );
    expect(m.dateFormat).toBe("Date, format YYYY-MM-DD");
    expect(m.numberFormat([])).toBe("Number");
    expect(m.numberFormat(["MiB", "GiB"])).toBe("Number, in MiB or GiB");
    expect(m.clauseInvalid("not a number.")).toBe("Invalid: not a number");
    expect(m.decimalSeparator).toBe(".");
  });

  it("words the query bar's narrow form", () => {
    const noun = { singular: "machine", plural: "machines" };
    expect(m.filtersApplied({ applied: 2 })).toBe("2 applied");
    expect(m.filtersApplied({ applied: 1200 })).toBe("1,200 applied");
    expect(m.searchEntry({ noun })).toBe("Search machines");
    expect(m.searchEntryPlaceholder).toBe("Search");
    expect(m.filterSheet({ noun })).toBe("Filter machines");
    expect(m.closeFilters).toBe("Close filters");
    expect(m.addFilter).toBe("Add filter");
    expect(m.chooseField).toBe("Choose a field");
    expect(m.chooseOperator({ label: "status" })).toBe(
      "Choose an operator for status",
    );
    expect(m.chooseValue({ label: "status" })).toBe(
      "Choose a value for status",
    );
    expect(m.addClause).toBe("Add");
    expect(m.goBack).toBe("Back");
    expect(m.clearAllFilters).toBe("Clear all");
    expect(m.filtersCleared({ count: buildExact(12), noun })).toBe(
      "Cleared the filters. 12 machines.",
    );
    expect(m.filtersCleared({ count: unknown, noun })).toBe(
      "Cleared the filters.",
    );
    expect(m.resultsUpdated({ count: buildExact(12), noun })).toBe(
      "Updated the results. 12 machines.",
    );
    expect(m.showResults({ count: buildExact(1) })).toBe("Show 1 result");
    expect(m.showResults({ count: buildExact(1234) })).toBe(
      "Show 1,234 results",
    );
    expect(m.showResults({ count: buildAtLeast(1000) })).toBe(
      "Show 1,000+ results",
    );
    expect(m.showResults({ count: unknown })).toBe("Show results");
    expect(
      m.filterStepChosen({
        chosen: "status",
        step: "Choose an operator for status",
      }),
    ).toBe("status chosen. Choose an operator for status.");
  });

  it("words the quick filters", () => {
    expect(m.appliedCount({ count: 2 })).toBe("2 applied");
    expect(m.appliedCount({ count: 1_200, condition: "inclusion" })).toBe(
      "1,200 applied",
    );
    expect(m.appliedCount({ count: 2, condition: "exclusion" })).toBe(
      "none of 2",
    );
    expect(m.allOptions).toBe("All");
    expect(m.searchOptions({ label: "pool" })).toBe("Search pool options");
    expect(m.optionsNone).toBe("No options");
    expect(m.optionsPending).toBe("Loading options");
    expect(m.optionExcluded({ value: "broken" })).toBe("broken, excluded");
    expect(m.optionsShown({ count: 1 })).toBe("1 option");
    expect(m.optionsShown({ count: 1_200 })).toBe("1,200 options");
    expect(m.submitQuickFilter).toBe("Apply");
  });

  it("words the timeline's collapsed events", () => {
    const exactly = (value: number) => ({ kind: "exact", value }) as const;
    expect(m.eventsShown({ shown: 8, total: exactly(20) })).toBe(
      "Showing 8 of 20 events",
    );
    expect(m.eventsShown({ shown: 1, total: exactly(1) })).toBe(
      "Showing 1 of 1 event",
    );
    expect(m.eventsShown({ shown: 0, total: exactly(0) })).toBe(
      "Showing 0 of 0 events",
    );
    expect(
      m.eventsShown({ shown: 8, total: { kind: "at-least", value: 21 } }),
    ).toBe("Showing 8 of at least 21 events");
    expect(m.eventsShown({ shown: 8, total: { kind: "unknown" } })).toBe(
      "Showing 8 events",
    );
    expect(m.eventsShown({ shown: 1, total: { kind: "unknown" } })).toBe(
      "Showing 1 event",
    );
    expect(m.eventsHidden(exactly(1200))).toBe("1,200 hidden");
    expect(m.eventsHidden({ kind: "at-least", value: 12 })).toBe(
      "At least 12 hidden",
    );
    expect(m.eventsHidden({ kind: "unknown" })).toBe("More not yet shown");
    expect(m.showMoreEvents(4)).toBe("Show 4 more");
    expect(m.showAllEvents).toBe("Show all");
  });

  it("words the timeline's controls", () => {
    expect(m.filterBy).toBe("Filter by:");
    expect([m.actorFilter, m.eventFilter, m.eventDate]).toEqual([
      "Actor",
      "Event",
      "Date",
    ]);
    expect(m.filterByField("Reviewer")).toBe("Filter by Reviewer");
    expect([
      m.resetFilters,
      m.reset,
      m.sortLatest,
      m.sortEarliest,
      m.orderByDate,
    ]).toEqual([
      "Reset filters",
      "Reset",
      "Latest",
      "Earliest",
      "Order by date",
    ]);
  });
});
