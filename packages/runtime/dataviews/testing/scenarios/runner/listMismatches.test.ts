import { describe, expect, it } from "vitest";
import { MACHINES, QUERY_BAR } from "../cases/fixtures.js";
import type { CaseExpectation } from "../cases/index.js";
import createScenarioStage from "./createScenarioStage.js";
import createStandInPage from "./createStandInPage.js";
import listMismatches from "./listMismatches.js";

const { driver } = createStandInPage({
  controls: [
    { role: "button", name: "Next\u00a0page", disabled: true },
    { role: "columnheader", name: "Name", in: ["Machines"] },
    { role: "columnheader", name: "", in: ["Machines"] },
    { role: "columnheader", name: "Status", in: ["Elsewhere"] },
    { role: "rowheader", name: "alpha", in: ["Machines"] },
  ],
  focus: { role: "button", name: "Next\u00a0page" },
  text: "Showing 1–2 out of\u00a05 rows",
});
const reading = createScenarioStage({
  records: MACHINES,
  parts: QUERY_BAR,
  query: "status=failed&cores__gte=4",
}).read();

/** What does not hold, over the one page and reading. */
const list = (expected: CaseExpectation, said: readonly string[] = []) =>
  listMismatches(driver, reading, expected, said);

describe("listMismatches", () => {
  it("finds nothing amiss where everything holds", () => {
    expect(
      list(
        {
          filter: ["status isAny failed", "cores gte 4"],
          search: null,
          controls: [["button", "Next page", { disabled: true }]],
          absent: [["button", "First page"]],
          focus: ["button", "Next page"],
          rows: 1,
          columns: { Machines: ["Name"] },
          shown: ["out of 5 rows"],
          hidden: ["Loading"],
          said: ["Added cores.", "Added status."],
          saidOnce: ["Added status."],
        },
        ["Added cores.", "Added status."],
      ),
    ).toEqual([]);
  });

  it.each<readonly [CaseExpectation, string]>([
    [{ page: 2 }, "page: wanted 2, found 1"],
    [{ focus: null }, 'focus: wanted null, found ["button","Next page"]'],
    [
      { counts: [[["button", "Next page"], 2]] },
      'how many ["button","Next page"]: wanted 2, found 1',
    ],
    [{ rows: 2 }, "rows: wanted 2, found 1"],
    [
      { columns: { Elsewhere: [] } },
      'columns of Elsewhere: wanted [], found ["Status"]',
    ],
    [{ shown: ["Loading"] }, "not shown: Loading"],
    [{ hidden: ["5 rows"] }, "shown: 5 rows"],
    [{ said: ["Added."] }, 'said: wanted ["Added."], found []'],
    [{ saidOnce: ["Added."] }, 'times "Added." is in "": wanted 1, found 0'],
    [
      { absent: [["button", "Next page"]] },
      'still there: ["button","Next page"]',
    ],
    [{ controls: [["link", null]] }, 'missing ["link",null]; there: []'],
  ])("says what of %j does not hold", (expected, mismatch) => {
    expect(list(expected)).toEqual([expect.stringContaining(mismatch)]);
  });

  it("names a focused control without a name by its role", () => {
    const page = createStandInPage({ focus: { role: "group", name: null } });
    expect(
      listMismatches(page.driver, reading, { focus: ["group", null] }, []),
    ).toEqual([]);
    expect(
      listMismatches(
        createStandInPage().driver,
        reading,
        { focus: ["group", null] },
        [],
      ),
    ).toEqual(['focus: wanted ["group",null], found null']);
  });
});
