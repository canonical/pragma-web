import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  EXAMPLE_MACHINES,
  MACHINE_VIEWS,
  MACHINES,
  QUERY_BAR,
} from "../cases/fixtures.js";
import type { CaseGiven } from "../cases/index.js";
import createScenarioStage from "./createScenarioStage.js";

/** A stage over the machines, observed as a mounted page observes it. */
const observeStage = (given: Partial<CaseGiven> = {}) => {
  const stage = createScenarioStage({
    records: MACHINES,
    parts: QUERY_BAR,
    ...given,
  });
  onTestFinished(stage.provider.observe());
  stage.begin();
  return stage;
};

describe("createScenarioStage", () => {
  it("starts from the case's query, preferences and selection", () => {
    const { read } = observeStage({
      query: "cores__gte=4&status=failed&sort=name__desc&page=2&size=10&q=be",
      preferences: { "table.t.hidden": ["status"] },
      selection: ["m-2"],
    });
    expect(read()).toEqual({
      filter: ["cores gte 4", "status isAny failed"],
      sort: ["name desc"],
      search: "be",
      page: 2,
      size: 10,
      cursor: null,
      refused: 0,
      selection: ["m-2"],
      preferences: { "table.t.hidden": ["status"] },
      url: "",
      requests: 0,
      history: [],
    });
  });

  it("counts the requests and the address's moves once it has begun", async () => {
    const { perform, read } = observeStage({ url: "status=failed" });
    await perform({ navigate: "status=nope" });
    expect(read()).toMatchObject({ refused: 1, history: [], requests: 0 });
    await perform({
      setPredicate: {
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      },
    });
    await perform({ setSearch: "beta" });
    expect(read()).toMatchObject({
      url: "status=failed&q=beta&page=1&size=50",
      history: ["push", "replace"],
    });
    expect(read().requests).toBeGreaterThan(0);
  });

  it("answers by hand where the case does", async () => {
    const { provider, perform, read } = observeStage({ manual: true });
    const readRows = () => provider.store.result.state.get().rows.ids;
    expect(readRows()).toEqual([]);
    await perform({ answer: { rows: ["m-2"], total: 1 } });
    expect(readRows()).toEqual(["m-2"]);
    await perform({ refresh: true });
    expect(read().requests).toBe(1);
  });

  it("reads the source at once on a server, asking for nothing", () => {
    const { provider, begin, read } = createScenarioStage({
      records: MACHINES,
      parts: QUERY_BAR,
      url: "status=failed",
      scripts: false,
    });
    begin();
    expect(provider.store.result.state.get().rows.ids).toEqual(["m-2"]);
    expect(read().requests).toBe(0);
  });

  it("declares what the case says, and refuses its conjunct with its reason", () => {
    const { provider } = observeStage({
      operators: { cores: ["gte"] },
      searchable: false,
      sortTerms: 1,
      cursors: true,
      refusing: { conjunct: "cores gte 48", reason: "at most 32" },
    });
    expect(provider.capabilities).toMatchObject({
      filter: { cores: ["gte"] },
      search: null,
      sort: { terms: 1 },
      pagination: { kind: "cursor" },
    });
    const { query } = provider.store;
    expect(
      query.setPredicate({ field: "cores", operator: "gte", operands: [4] }),
    ).toEqual([]);
    expect(
      query.setPredicate({ field: "cores", operator: "gte", operands: [48] }),
    ).toMatchObject([{ field: "cores", reason: "at most 32" }]);
  });

  it("opens a view, hears another tab, and selects", async () => {
    const { provider, perform, read } = observeStage({ views: MACHINE_VIEWS });
    await vi.waitFor(() =>
      expect(provider.views?.state.get().views).toHaveLength(2),
    );
    await perform({ openView: "failed" });
    expect(read().filter).toEqual(["status isAny failed"]);
    await perform({ changeView: "failed", query: "status=running" });
    await perform({ select: ["m-1"] });
    expect(read().selection).toEqual(["m-1"]);
    expect(provider.views?.state.get().current?.name).toBe("Failed");
  });

  it("lets the views be read from a step on", async () => {
    const { perform, provider } = observeStage({ unreadableViews: "blocked" });
    const waitFor = (status: string) =>
      vi.waitFor(() =>
        expect(provider.views?.state.get().listing.status).toBe(status),
      );
    await waitFor("failed");
    await perform({ allowViews: true });
    provider.views?.refresh();
    await waitFor("ready");
  });

  it("waits for the example API, which declares its own operators", async () => {
    vi.stubGlobal("location", new URL("https://example.com/"));
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const { provider, answerAll } = observeStage({
      records: EXAMPLE_MACHINES,
      endpoint: "live",
    });
    await answerAll();
    expect(provider.store.result.state.get().rows.ids).toContain("m-01");
  });

  it("takes a filter its source does not declare", async () => {
    const { perform, read } = observeStage({ manual: true, operators: {} });
    await perform({
      adopt: [{ field: "cores", operator: "gte", operands: [4] }],
    });
    expect(read().filter).toEqual(["cores gte 4"]);
  });

  it("has no views but those the case gives", () => {
    expect(observeStage().provider.views).toBeNull();
    expect(
      observeStage({ unreadableViews: "blocked" }).provider.views,
    ).not.toBeNull();
  });
});
