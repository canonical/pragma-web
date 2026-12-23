import { describe, expect, it } from "vitest";
import { MACHINES, QUERY_BAR } from "../cases/fixtures.js";
import type { ScenarioCase } from "../cases/index.js";
import createStandInPage from "./createStandInPage.js";
import runCase from "./runCase.js";

const ENTRY = { role: "combobox", name: "Filter records" };

/** A case over the machines, with what a test changes. */
const buildCase = (changes: Partial<ScenarioCase> = {}): ScenarioCase => ({
  id: "BAR.TEST.1",
  title: "a case",
  part: "QueryBar",
  given: { records: MACHINES, parts: QUERY_BAR },
  steps: [],
  expect: {},
  ...changes,
});

describe("runCase", () => {
  it("does each step to the page, in order, and disposes it", async () => {
    const { driver, calls } = createStandInPage({ controls: [ENTRY] });
    await runCase(
      buildCase({
        given: {
          records: MACHINES,
          parts: QUERY_BAR,
          scripts: false,
          width: 320,
          focus: ["combobox", null],
        },
        steps: [
          { hydrate: true },
          { press: ["combobox", "Filter records"] },
          { focus: ["combobox", "Filter records"] },
          { type: "sta", on: ["combobox", "Filter records"] },
          { key: "Enter", on: ["combobox", "Filter records"], shift: true },
          { key: "Escape" },
          { setSearch: "beta" },
          { check: { search: "beta" } },
          { resize: 1024 },
          { leave: true },
        ],
        expect: { search: "beta" },
      }),
      (setup) => {
        expect(setup).toMatchObject({
          parts: QUERY_BAR,
          messages: {},
          scripts: false,
        });
        return driver;
      },
    );
    expect(calls).toEqual([
      ["resize", 320],
      ["focus", ENTRY],
      ["hydrate"],
      ["press", ENTRY],
      ["focus", ENTRY],
      ["type", ENTRY, "sta"],
      ["pressKey", ENTRY, { key: "Enter", shift: true }],
      ["pressKey", null, { key: "Escape" }],
      ["resize", 1024],
      ["leave"],
      ["dispose"],
    ]);
  });

  it("hands over the words of the case", async () => {
    const messages = { search: "Find" };
    await runCase(
      buildCase({ given: { records: MACHINES, parts: [], messages } }),
      (setup) => {
        expect(setup).toMatchObject({ messages, scripts: true });
        return createStandInPage().driver;
      },
    );
  });

  it("rejects with everything that did not hold, part-way and at the end", async () => {
    const { driver, calls } = createStandInPage();
    await expect(
      runCase(
        buildCase({
          steps: [{ check: { page: 3 } }],
          expect: { search: "beta" },
        }),
        () => driver,
      ),
    ).rejects.toThrow(
      'page: wanted 3, found 1\nsearch: wanted "beta", found null',
    );
    expect(calls).toEqual([["dispose"]]);
  });

  it("rejects where a step names a control that is not there", async () => {
    const { driver, calls } = createStandInPage({ controls: [ENTRY] });
    await expect(
      runCase(
        buildCase({ steps: [{ press: ["combobox", "Page"] }] }),
        () => driver,
      ),
    ).rejects.toThrow('no ["combobox","Page"] to reach');
    expect(calls).toEqual([["dispose"]]);
  });

  it("mounts a second page over the same provider, and drives each alone", async () => {
    const pages = [
      createStandInPage({ controls: [ENTRY], announcements: ["Added."] }),
      createStandInPage({ controls: [ENTRY] }),
    ];
    const setups: unknown[] = [];
    const running = runCase(
      buildCase({
        given: {
          records: MACHINES,
          parts: QUERY_BAR,
          beside: { parts: QUERY_BAR, messages: { search: "Find" } },
        },
        steps: [
          { press: ["combobox", null] },
          { beside: { focus: ["combobox", null] } },
        ],
        expect: { said: [], beside: { controls: [["button", "Save"]] } },
      }),
      (setup) => {
        const page = pages.at(setups.length);
        setups.push(setup);
        if (page === undefined) throw new Error("expected two mounts");
        return page.driver;
      },
    );
    await expect(running).rejects.toThrow(
      /^beside: missing \["button","Save"\]/,
    );
    expect(setups).toMatchObject([
      { messages: {} },
      { messages: { search: "Find" } },
    ]);
    expect(pages.map(({ calls }) => calls)).toEqual([
      [["press", ENTRY], ["dispose"]],
      [["focus", ENTRY], ["dispose"]],
    ]);
  });

  it("fails over a second page the case does not give", async () => {
    await expect(
      runCase(
        buildCase({ expect: { beside: {} } }),
        () => createStandInPage().driver,
      ),
    ).rejects.toThrow("the case gives one page");
  });

  it("holds where the mount fails as the case says, and only then", async () => {
    const scenario = buildCase({ expect: { mountFails: "declares search" } });
    const fail = (reason: string) => () => {
      throw new Error(reason);
    };
    await expect(
      runCase(scenario, fail("a source that declares search")),
    ).resolves.toBeUndefined();
    await expect(runCase(scenario, fail("offline"))).rejects.toThrow("offline");
    const { driver, calls } = createStandInPage();
    await expect(runCase(scenario, () => driver)).rejects.toThrow(
      "mounted, though wanted to fail: declares search",
    );
    expect(calls).toEqual([["dispose"]]);
  });
});
