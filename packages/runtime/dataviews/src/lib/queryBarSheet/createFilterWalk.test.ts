import { describe, expect, it } from "vitest";
import buildCountedPage from "../../../testing/buildCountedPage.js";
import createSheetParts from "../../../testing/createSheetParts.js";
import type { KeyPress } from "../keyboard/index.js";

describe("createFilterWalk", () => {
  it("walks a field, an operator and values, said and focused a step at a time", () => {
    const { sheet, read, readList, choose, press, said, listFilter } =
      createSheetParts();
    sheet.startWalk();
    expect(readList()).toMatchObject({
      step: "field",
      label: "Choose a field",
      multiple: false,
      emptyText: null,
      loading: false,
      tabStop: "add-filter:field:status",
    });
    expect(readList().options.at(0)).toEqual({
      id: "add-filter:field:status",
      label: "status",
      hint: null,
      name: "status",
      selected: false,
    });
    expect(read().focus).toEqual({
      kind: "control",
      id: "add-filter:field:status",
    });
    expect(press("Enter")).toBe(true);
    expect(readList()).toMatchObject({
      step: "operator",
      label: "Choose an operator for status",
    });
    expect(read().focus).toMatchObject({ id: "add-filter:operator:isAny" });
    choose("is any of");
    expect(readList()).toMatchObject({ step: "value", multiple: true });
    expect(press(" ")).toBe(true);
    choose("ready");
    expect(readList().options.map(({ selected }) => selected)).toEqual([
      true,
      true,
    ]);
    expect(readList().tabStop).toBe("add-filter:value:ready");
    sheet.add();
    expect(listFilter()).toEqual(["status isAny failed ready"]);
    expect(read().walk.step).toBe("closed");
    expect(read().focus).toEqual({
      kind: "first",
      ids: [read().clauses.at(0)?.removeId, "sheet-filters"],
    });
    expect(said).toEqual([
      "Choose a field",
      "status chosen. Choose an operator for status.",
      "is any of chosen. Choose a value for status.",
      "Added status is any of failed, ready. 2 items.",
    ]);
  });

  it("names an option by its label and its hint", () => {
    const { walkTo, readList } = createSheetParts();
    walkTo("cores");
    const [option] = readList().options;
    expect(option?.hint).toBe("≥");
    expect(option?.name).toBe("at least, ≥");
  });

  it("moves through the options and stops at either end", () => {
    const { sheet, press, read, readList } = createSheetParts();
    sheet.startWalk();
    const ids = readList().options.map(({ id }) => id);
    const visit = (key: string): string => {
      expect(press(key)).toBe(true);
      expect(read().focus).toEqual({
        kind: "control",
        id: readList().tabStop,
      });
      return readList().tabStop;
    };
    expect(visit("ArrowUp")).toBe(ids.at(0));
    expect(visit("ArrowDown")).toBe(ids.at(1));
    expect(visit("End")).toBe(ids.at(-1));
    expect(visit("ArrowDown")).toBe(ids.at(-1));
    expect(visit("Home")).toBe(ids.at(0));
    expect(press("a")).toBe(false);
    expect(readList().step).toBe("field");
  });

  it("rests the stop where focus arrives", () => {
    const { sheet, readList } = createSheetParts();
    sheet.startWalk();
    sheet.arrive("add-filter:field:cores");
    expect(readList().tabStop).toBe("add-filter:field:cores");
    sheet.arrive("sheet");
    sheet.leave();
    expect(readList().tabStop).toBe("add-filter:field:cores");
  });

  it("keeps its keys from controls that are none of its own", () => {
    const { sheet, press } = createSheetParts();
    expect(press("Escape")).toBe(false);
    expect(press("Enter")).toBe(false);
    sheet.startWalk();
    const key: KeyPress = {
      key: "Enter",
      shift: false,
      modified: false,
      composing: false,
      caret: null,
    };
    expect(sheet.press("sheet", key)).toBe(false);
    expect(sheet.press("sheet", { ...key, key: "ArrowDown" })).toBe(false);
    expect(sheet.press("sheet", { ...key, key: "Escape" })).toBe(true);
  });

  it("changes nothing by an option that stands no more, or Add before the value", () => {
    const { sheet, read, said } = createSheetParts();
    sheet.startWalk();
    const { walk } = read();
    sheet.choose("add-filter:field:gone");
    sheet.add();
    expect(read().walk).toBe(walk);
    expect(said).toHaveLength(1);
  });

  it("goes back a step at a time, on what was chosen, and out of the first", () => {
    const { sheet, walkTo, read, readList, said, listFilter } =
      createSheetParts();
    walkTo("status", "is none of");
    sheet.goBack();
    expect(said.at(-1)).toBe("Choose an operator for status");
    expect(readList().tabStop).toBe("add-filter:operator:isNone");
    expect(readList().options.filter(({ selected }) => selected)).toHaveLength(
      1,
    );
    sheet.goBack();
    expect(said.at(-1)).toBe("Choose a field");
    expect(read().focus).toMatchObject({ id: "add-filter:field:status" });
    expect(readList().options.at(0)?.selected).toBe(true);
    sheet.goBack();
    expect(read().walk.step).toBe("closed");
    expect(read().focus).toEqual({ kind: "control", id: "add-filter" });
    expect(listFilter()).toEqual([]);
  });

  it("does nothing by Back while it is closed", () => {
    const { sheet, read, said } = createSheetParts();
    sheet.goBack();
    expect(read()).toMatchObject({ walk: { step: "closed" }, focus: null });
    expect(said).toEqual([]);
  });

  it("leaves on Escape, or as the dialog is asked to close", () => {
    const { sheet, walkTo, press, read } = createSheetParts();
    walkTo("status");
    expect(press("Escape")).toBe(true);
    expect(read()).toMatchObject({
      walk: { step: "closed" },
      focus: { id: "add-filter" },
    });
    expect(sheet.cancel()).toBe(false);
    sheet.startWalk();
    expect(sheet.cancel()).toBe(true);
    expect(read().walk.step).toBe("closed");
  });

  it("drops the filter being built as the sheet closes, focus where it is", () => {
    const { sheet, walkTo, read } = createSheetParts();
    walkTo("status");
    sheet.setOpen(false);
    expect(read()).toMatchObject({ walk: { step: "closed" }, focus: null });
  });

  it("takes a typed value, and says why one cannot apply until it changes", () => {
    const { sheet, walkTo, press, read, readInput, said, listFilter } =
      createSheetParts();
    walkTo("cores", "at least");
    expect(readInput()).toEqual({
      step: "value",
      kind: "input",
      label: "Choose a value for cores",
      id: "add-filter:input",
      inputLabel: "Value for cores",
      value: "",
      format: "Number",
      template: null,
      fault: null,
    });
    expect(read().focus).toEqual({ kind: "control", id: "add-filter:input" });
    sheet.add();
    expect(readInput().fault).toBe("Enter a value to apply this restriction.");
    expect(said.at(-1)).toBe(readInput().fault);
    sheet.type("lots");
    expect(readInput()).toMatchObject({ value: "lots", fault: null });
    expect(press("a")).toBe(false);
    expect(press("Enter")).toBe(true);
    expect(readInput().fault).toMatch(/^Invalid: /);
    sheet.type("4");
    expect(press("Enter", { composing: true })).toBe(false);
    expect(press("Escape", { composing: true })).toBe(false);
    expect(listFilter()).toEqual([]);
    expect(press("Enter")).toBe(true);
    expect(listFilter()).toEqual(["cores gte 4"]);
  });

  it.each([
    { field: "name", format: null, template: null },
    {
      field: "built",
      format: "Date, format YYYY-MM-DD",
      template: "YYYY-MM-DD",
    },
  ])(
    "shows the format a value of $field takes",
    ({ field, format, template }) => {
      const { walkTo, press, readInput } = createSheetParts();
      walkTo(field);
      press("Enter");
      expect(readInput()).toMatchObject({ format, template });
    },
  );

  it("asks for a choice's values before Add", () => {
    const { sheet, walkTo, choose, readList, said } = createSheetParts();
    walkTo("status", "is any of");
    sheet.add();
    expect(readList().fault).toBe("Enter a value to apply this restriction.");
    expect(said.at(-1)).toBe(readList().fault);
    choose("failed");
    expect(readList().fault).toBeNull();
  });

  it("adds presence at its operator, which brings its value", () => {
    const { walkTo, listFilter } = createSheetParts();
    walkTo("owner", "has no value");
    expect(listFilter()).toEqual(["owner isSet false"]);
  });

  it.each([
    { params: "cores__lte=8", operator: "at least", typed: "2" },
    { params: "cores__gte=2", operator: "at most", typed: "8" },
  ])(
    "asks for the range a bound joins, from $params",
    ({ params, operator, typed }) => {
      const { sheet, walkTo, read } = createSheetParts(params);
      walkTo("cores", operator);
      sheet.type(typed);
      sheet.add();
      expect(read().clauses).toHaveLength(1);
      expect(read().focus).toMatchObject({
        ids: [read().clauses.at(0)?.removeId, "sheet-filters"],
      });
    },
  );

  it("writes and says nothing of a filter the query holds, and asks for its chip", () => {
    const { sheet, walkTo, read, said, group } = createSheetParts(
      "status=failed&status=ready",
    );
    const { slice } = group.state.get();
    walkTo("status", "is any of", "ready", "failed");
    sheet.add();
    expect(group.state.get().slice).toBe(slice);
    expect(said).toHaveLength(3);
    expect(read().focus).toMatchObject({
      ids: [read().clauses.at(0)?.removeId, "sheet-filters"],
    });
  });

  it("stays on the step, saying why, where the source refuses the filter", () => {
    const { sheet, walkTo, readList, said } = createSheetParts("", {
      refuse: (filter) => (filter.length > 0 ? "too many filters" : null),
    });
    walkTo("status", "is any of", "ready");
    sheet.add();
    expect(readList().step).toBe("value");
    expect(readList().fault).toContain("Too many filters");
    expect(said.at(-1)).toBe(readList().fault);
  });

  it("asks for the filters where the page took the new filter away at once", () => {
    const { sheet, walkTo, read, group } = createSheetParts();
    group.state.subscribe(() => {
      if (group.state.get().slice.filter.length > 0) group.clear(["filter"]);
    });
    walkTo("status", "is any of", "ready");
    sheet.add();
    expect(read().focus).toEqual({ kind: "first", ids: ["sheet-filters"] });
  });

  describe("over options the server lists", () => {
    it("rests on the list while they load, then on the first", () => {
      const { sheet, walkTo, read, readList, manual } = createSheetParts("", {
        isManual: true,
      });
      walkTo("pool", "is any of");
      expect(readList()).toMatchObject({
        loading: true,
        options: [],
        emptyText: "Loading suggestions",
        tabStop: "add-filter:list",
      });
      expect(read().focus).toEqual({
        kind: "control",
        id: "add-filter:list",
      });
      sheet.focused();
      sheet.arrive("add-filter:list");
      manual
        .readLatest()
        .deliver({ status: "succeeded", page: buildCountedPage(1, ["gpu"]) });
      expect(readList()).toMatchObject({ loading: false, emptyText: null });
      expect(readList().options.at(0)?.name).toBe("gpu, 1 item");
      expect(read().focus).toMatchObject({ id: "add-filter:value:gpu" });
    });

    it("says so where they list none", () => {
      const { walkTo, readList, manual } = createSheetParts("", {
        isManual: true,
      });
      manual
        .readLatest()
        .deliver({ status: "succeeded", page: buildCountedPage(0, []) });
      walkTo("pool", "is any of");
      expect(readList()).toMatchObject({
        loading: false,
        emptyText: "No matches",
      });
    });

    it("keeps them while the next result is awaited", () => {
      const { walkTo, readList, manual, group } = createSheetParts("", {
        isManual: true,
      });
      manual
        .readLatest()
        .deliver({ status: "succeeded", page: buildCountedPage(1, ["gpu"]) });
      walkTo("pool", "is any of");
      group.setSearch("web");
      expect(readList()).toMatchObject({ loading: false, emptyText: null });
      expect(readList().options).toHaveLength(1);
    });

    it("moves on from an option that leaves, only while focus is in the list", () => {
      const { sheet, walkTo, press, read, readList, manual, group } =
        createSheetParts("", { isManual: true });
      const answer = (...pools: readonly string[]): void => {
        group.setSearch(pools.join());
        manual
          .readLatest()
          .deliver({ status: "succeeded", page: buildCountedPage(1, pools) });
      };
      answer("a", "b", "c");
      walkTo("pool", "is any of");
      press("End");
      sheet.focused();
      // It stands, in another place.
      answer("c", "a");
      expect(readList().tabStop).toBe("add-filter:value:c");
      expect(read().focus).toBeNull();
      answer("a");
      expect(read().focus).toMatchObject({ id: "add-filter:value:a" });
      sheet.focused();
      sheet.arrive("sheet");
      answer("b");
      expect(readList().tabStop).toBe("add-filter:value:b");
      expect(read().focus).toBeNull();
    });
  });
});
