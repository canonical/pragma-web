/** The query bar's cases: clauses, focus, quick filters and the narrow form. */

import { HOSTS, MACHINES, POOLS, QUERY_BAR, ZONES } from "./fixtures.js";
import type { ScenarioCase } from "./types.js";

/** Dates a field offers by name, each settled when it is chosen. */
const SINCE_FEBRUARY = {
  label: "Since February",
  resolve: () => ({ operator: "gte", operands: ["2026-02-01"] }),
};
const SINCE_MARCH = {
  label: "Since March",
  resolve: () => ({ operator: "gte", operands: ["2026-03-01"] }),
};

/** Ways to filter a status by name, the second failing if it is resolved. */
const OUT_OF_ORDER = {
  label: "Out of order",
  resolve: () => ({ operator: "isAny", operands: ["broken"] }),
};
const NEVER_CHOSEN = {
  label: "Never chosen",
  resolve: () => {
    throw new Error("resolved, though never chosen");
  },
};

/** Building a clause, and editing one in its chip. */
export const BAR_CLAUSE_CASES: readonly ScenarioCase[] = [
  {
    id: "BAR.BUILD.1",
    title:
      "Field, operator and values by keys make one chip, and the count is said",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "status", on: ["combobox", "Filter records"] },
      { key: "Enter" },
      { key: "Enter", on: ["combobox", "Operator for status"] },
      { type: "dep", on: ["combobox", "Value for status"] },
      { key: "Enter", on: ["combobox", "Value for status"] },
      { type: "rea", on: ["combobox", "Value for status"] },
      { key: "Enter", on: ["combobox", "Value for status"] },
      { key: "Enter", on: ["combobox", "Value for status"] },
    ],
    expect: {
      filter: ["status isAny deployed,ready"],
      controls: [["group", "status is any of deployed, ready"]],
      focus: ["combobox", "Filter records"],
      saidOnce: ["Added status is any of deployed, ready. 2 records."],
    },
  },
  {
    id: "BAR.BUILD.2",
    title:
      "A typed symbol settles the operator, and a value may carry its unit",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "memory", on: ["combobox", "Filter records"] },
      { key: "Enter" },
      { type: ">6", on: ["combobox", "Operator for memory"] },
      {
        check: {
          controls: [
            [
              "combobox",
              "Value for memory",
              { value: "6", description: "Number, in MiB or GiB" },
            ],
          ],
        },
      },
      { type: "64 GiB", on: ["combobox", "Value for memory"] },
      { key: "Enter", on: ["combobox", "Value for memory"] },
    ],
    expect: {
      filter: ["memory gte 65536"],
      controls: [["group", "memory at least 64 GiB"]],
      saidOnce: ["Read as at least"],
    },
  },
  {
    id: "BAR.EDIT.1",
    title:
      "Pressing a chip's value edits it in place; Enter returns focus to that part",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [
      { press: ["button", "deployed"] },
      { press: ["option", "ready"] },
      { key: "Enter", on: ["combobox", "Value for status"] },
    ],
    expect: {
      filter: ["status isAny ready"],
      focus: ["button", "ready"],
      saidOnce: ["Changed to status is ready."],
    },
  },
  {
    id: "BAR.EDIT.2",
    title: "Invalid text on leaving cancels the edit and keeps the clause",
    part: "QueryBar",
    given: { records: HOSTS, query: "memory__gte=65536", parts: QUERY_BAR },
    steps: [
      { press: ["button", "64 GiB"] },
      { type: "lots", on: ["combobox", "Value for memory"] },
      { leave: true },
    ],
    expect: {
      filter: ["memory gte 65536"],
      controls: [["button", "64 GiB"]],
      absent: [["combobox", "Value for memory"]],
    },
  },
  {
    id: "BAR.EDIT.3",
    title: "A change from outside leaves an edit's text and focus alone",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [
      { press: ["button", "deployed"] },
      { type: "rea", on: ["combobox", "Value for status"] },
      { setPredicate: { field: "pool", operator: "isAny", operands: ["gpu"] } },
    ],
    expect: {
      filter: ["pool isAny gpu", "status isAny deployed"],
      focus: ["combobox", "Value for status"],
      controls: [
        ["combobox", "Value for status", { value: "rea" }],
        ["group", "pool is gpu"],
      ],
    },
  },
  {
    id: "BAR.RANGE.1",
    title: "Removing a range takes both bounds in one change",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "memory__gte=8192&memory__lte=65536&pool=gpu&page=1&size=50",
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Remove memory at least 8 GiB and at most 64 GiB"] },
    ],
    expect: {
      filter: ["pool isAny gpu"],
      history: ["push"],
      requests: 1,
      saidOnce: ["Removed memory at least 8 GiB and at most 64 GiB."],
    },
  },
  {
    id: "BAR.BUILD.3",
    title:
      "By pointer the same steps make a chip, applied when focus leaves the bar",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { press: ["option", "status"] },
      { press: ["option", "is none of"] },
      { press: ["option", "broken"] },
      { check: { filter: [] } },
      { leave: true },
    ],
    expect: {
      filter: ["status isNone broken"],
      controls: [["group", "status is none of broken"]],
    },
  },
  {
    id: "BAR.BUILD.4",
    title: "A presence clause applies with its operator and has no value part",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "owner", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { press: ["option", "has no value"] },
    ],
    expect: {
      filter: ["owner isSet false"],
      controls: [["group", "owner has no value"]],
      focus: ["combobox", "Filter records"],
    },
  },
  {
    id: "BAR.BUILD.5",
    title: "A date's entry states its format",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "seen", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { type: "<=", on: ["combobox", "Operator for seen"] },
      {
        check: {
          controls: [
            [
              "combobox",
              "Value for seen",
              { descriptionIncludes: "Date, format YYYY-MM-DD" },
            ],
          ],
        },
      },
      { type: "2026-02-28", on: ["combobox", "Value for seen"] },
      { key: "Enter", on: ["combobox", "Value for seen"] },
    ],
    expect: { filter: ["seen lte 2026-02-28"] },
  },
  {
    id: "BAR.BUILD.6",
    title:
      "Tab takes each part typed whole and past the last applies the chip; an incomplete draft is dropped",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "status", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { type: "is any of", on: ["combobox", "Operator for status"] },
      { key: "Tab", on: ["combobox", "Operator for status"] },
      { type: "ready", on: ["combobox", "Value for status"] },
      { key: "Tab", on: ["combobox", "Value for status"] },
      {
        check: {
          filter: ["status isAny ready"],
          focus: ["combobox", "Filter records"],
        },
      },
      { type: "pool", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { type: ":", on: ["combobox", "Operator for pool"] },
      { key: "Tab", on: ["combobox", "Value for pool"] },
    ],
    expect: {
      filter: ["status isAny ready"],
      absent: [
        ["group", "pool"],
        ["combobox", "Value for pool"],
      ],
    },
  },
  {
    id: "BAR.BUILD.7",
    title: "Escape closes the list first, then drops the draft",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "pool", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { focus: ["combobox", "Operator for pool"] },
      {
        check: {
          controls: [["combobox", "Operator for pool", { expanded: true }]],
        },
      },
      { key: "Escape" },
      {
        check: {
          controls: [
            ["group", "pool"],
            ["combobox", "Operator for pool", { expanded: false }],
          ],
        },
      },
      { key: "Escape", on: ["combobox", "Operator for pool"] },
    ],
    expect: { absent: [["group", "pool"]], filter: [] },
  },
  {
    id: "BAR.BUILD.8",
    title: "A decimal is read and written with the messages' separator",
    part: "QueryBar",
    given: {
      records: HOSTS,
      messages: { decimalSeparator: "," },
      parts: QUERY_BAR,
    },
    steps: [
      { type: "memory", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { type: ">=1,5 GiB", on: ["combobox", "Operator for memory"] },
      { key: "Enter", on: ["combobox", "Value for memory"] },
    ],
    expect: { filter: ["memory gte 1536"], controls: [["button", "1,5 GiB"]] },
  },
  {
    id: "BAR.BUILD.9",
    title:
      "While a server's options have not come the field says suggestions load, not that none match",
    part: "QueryBar",
    given: {
      records: ZONES,
      manual: true,
      facets: ["zone"],
      operators: { zone: ["isAny"] },
      parts: QUERY_BAR,
    },
    steps: [
      { type: "zone", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Operator for zone"] },
    ],
    expect: { shown: ["Loading suggestions"], hidden: ["No matches"] },
  },
  {
    id: "BAR.BUILD.10",
    title: "Each value picked is said, with how to apply",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "status", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Operator for status"] },
      { type: "dep", on: ["combobox", "Value for status"] },
      { key: "Enter", on: ["combobox", "Value for status"] },
    ],
    expect: {
      filter: [],
      saidOnce: ["status is deployed. Enter again to apply it."],
    },
  },
  {
    id: "BAR.BUILD.11",
    title: "Moving to another item of the bar applies a finished draft",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { press: ["option", "status"] },
      { press: ["option", "is any of"] },
      { press: ["option", "ready"] },
      { focus: ["combobox", "Filter records"] },
    ],
    expect: {
      filter: ["status isAny ready"],
      focus: ["combobox", "Filter records"],
    },
  },
  {
    id: "BAR.PRESETS.1",
    title:
      "A field's presets come first among its values, and resolve only when chosen",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [
        {
          part: "QueryBar",
          presets: {
            status: [OUT_OF_ORDER, NEVER_CHOSEN],
          },
        },
      ],
    },
    steps: [
      { type: "status", on: ["combobox", "Filter records"] },
      { key: "Enter" },
      { key: "Enter", on: ["combobox", "Operator for status"] },
      {
        check: {
          controls: [
            ["option", "deployed"],
            ["option", "Never chosen"],
          ],
        },
      },
      { key: "ArrowDown", on: ["combobox", "Value for status"] },
      { key: "Enter" },
    ],
    expect: { filter: ["status isAny broken"] },
  },
  {
    id: "BAR.PRESETS.2",
    title: "A preset may be typed; text that fits several is invalid",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [
        {
          part: "QueryBar",
          presets: {
            seen: [SINCE_FEBRUARY, SINCE_MARCH],
          },
        },
      ],
    },
    steps: [
      { type: "seen", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { type: ">=", on: ["combobox", "Operator for seen"] },
      { type: "since february", on: ["combobox", "Value for seen"] },
      { key: "Enter", on: ["combobox", "Value for seen"] },
      { check: { filter: ["seen gte 2026-02-01"] } },
      { type: "seen", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { type: "<=", on: ["combobox", "Operator for seen"] },
      { type: "since", on: ["combobox", "Value for seen"] },
      { key: "Enter", on: ["combobox", "Value for seen"] },
    ],
    expect: {
      filter: ["seen gte 2026-02-01"],
      controls: [["combobox", "Value for seen", { invalid: true }]],
    },
  },
  {
    id: "BAR.EDIT.4",
    title:
      "Changing a chip's operator moves the clause, and the chip keeps the focus",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [{ press: ["button", "is"] }, { press: ["option", "is none of"] }],
    expect: {
      filter: ["status isNone deployed"],
      focus: ["button", "is none of"],
    },
  },
  {
    id: "BAR.EDIT.5",
    title: "An edit left as it was writes nothing and says nothing",
    part: "QueryBar",
    given: { records: HOSTS, query: "memory__gte=1500", parts: QUERY_BAR },
    steps: [
      { press: ["button", "1.46484375 GiB"] },
      { key: "Enter", on: ["combobox", "Value for memory"] },
    ],
    expect: {
      filter: ["memory gte 1500"],
      requests: 0,
      said: [],
      absent: [["combobox", "Value for memory"]],
    },
  },
  {
    id: "BAR.EDIT.6",
    title:
      "Escape cancels an edit whose field was changed, and focus goes to the value it still holds",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [
      { press: ["button", "status"] },
      { press: ["option", "pool"] },
      { key: "Escape", on: ["combobox", "Value for pool"] },
      { key: "Escape", on: ["combobox", "Value for pool"] },
    ],
    expect: {
      filter: ["status isAny deployed"],
      controls: [["group", "status is deployed"]],
      focus: ["button", "deployed"],
    },
  },
  {
    id: "BAR.EDIT.7",
    title:
      "Leaving with an operator highlighted applies it, as leaving applies any choice made",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [
      { press: ["button", "is"] },
      { focus: ["combobox", "Operator for status"] },
      { key: "ArrowDown" },
      { key: "ArrowDown" },
      { leave: true },
    ],
    expect: { filter: ["status isNone deployed"] },
  },
  {
    id: "BAR.EDIT.8",
    title: "Back during a draft ends it",
    part: "QueryBar",
    given: { records: HOSTS, url: "", parts: QUERY_BAR },
    steps: [
      { type: "status", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { navigate: "q=web" },
    ],
    expect: {
      search: "web",
      absent: [
        ["group", "status"],
        ["combobox", "Operator for status"],
      ],
    },
  },
  {
    id: "BAR.RANGE.2",
    title:
      "Each bound of a range edits in place, and focus returns to that bound",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "memory__gte=8192&memory__lte=65536",
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "at most 64 GiB"] },
      { type: "32 GiB", on: ["combobox", "Upper bound for memory"] },
      { key: "Enter", on: ["combobox", "Upper bound for memory"] },
    ],
    expect: {
      filter: ["memory gte 8192", "memory lte 32768"],
      focus: ["button", "at most 32 GiB"],
    },
  },
  {
    id: "BAR.RANGE.3",
    title:
      "Tab walks from the lower bound to the upper one, writing what changed",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "memory__gte=8192&memory__lte=65536",
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "memory"] },
      { type: "16 GiB", on: ["combobox", "Lower bound for memory"] },
      { key: "Tab", on: ["combobox", "Lower bound for memory"] },
    ],
    expect: {
      filter: ["memory gte 16384", "memory lte 65536"],
      focus: ["combobox", "Upper bound for memory"],
    },
  },
  {
    id: "BAR.RANGE.4",
    title: "A bound moved past the other splits the range into two chips",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "memory__gte=16384&memory__lte=32768",
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "at least 16 GiB"] },
      { type: "128 GiB", on: ["combobox", "Lower bound for memory"] },
      { key: "Enter", on: ["combobox", "Lower bound for memory"] },
    ],
    expect: {
      filter: ["memory gte 131072", "memory lte 32768"],
      controls: [
        ["group", "memory at least 128 GiB"],
        ["group", "memory at most 32 GiB"],
      ],
    },
  },
  {
    id: "BAR.EDIT.9",
    title:
      "Pressing another chip's remove ends an open edit and removes that chip",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&pool=gpu",
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "deployed"] },
      { check: { controls: [["combobox", "Value for status"]] } },
      { press: ["button", "Remove pool is gpu"] },
    ],
    expect: {
      absent: [["combobox", "Value for status"]],
      filter: ["status isAny deployed"],
    },
  },
  {
    id: "BAR.BUILD.12",
    title: "A draft goes with its remove control, or with Delete on its part",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "status", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { press: ["button", "Remove status"] },
      { check: { absent: [["group", "status"]] } },
      { type: "status", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { key: "Delete", on: ["button", "status"] },
    ],
    expect: { absent: [["group", "status"]], filter: [] },
  },
  {
    id: "BAR.CLAUSE.3",
    title:
      "Two any-of sets on a field that holds several values are two chips, and both apply",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "tags=ex-gpu&tags__isAny__1=ex-nvme",
      parts: QUERY_BAR,
    },
    steps: [],
    expect: {
      filter: ["tags isAny ex-gpu", "tags isAny ex-nvme"],
      controls: [
        ["group", "tags is ex-gpu"],
        ["group", "tags is ex-nvme"],
      ],
    },
  },
];

/** What the bar says of its clauses, clears and keeps. */
export const BAR_STATE_CASES: readonly ScenarioCase[] = [
  {
    id: "BAR.WARN.1",
    title: "A clause that contradicts another warns once and offers a merge",
    part: "QueryBar",
    given: { records: HOSTS, query: "memory__gte=131072", parts: QUERY_BAR },
    steps: [
      { type: "memory", on: ["combobox", "Filter records"] },
      { key: "Enter" },
      { type: "<=", on: ["combobox", "Operator for memory"] },
      { type: "64 GiB", on: ["combobox", "Value for memory"] },
      { key: "Enter", on: ["combobox", "Value for memory"] },
      { press: ["button", "Merge the memory filters"] },
    ],
    expect: {
      filter: ["memory gte 65536", "memory lte 131072"],
      focus: ["button", "memory"],
      saidOnce: [
        "Merged the memory filters.",
        "The memory filters cannot all hold, so nothing matches.",
      ],
    },
  },
  {
    id: "BAR.WARN.2",
    title: "A contradiction that came with the link is shown and not said",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&status__isAny__1=ready",
      parts: QUERY_BAR,
    },
    steps: [],
    expect: {
      shown: ["The status filters cannot all hold, so nothing matches."],
      said: [],
    },
  },
  {
    id: "BAR.REFUSED.1",
    title:
      "A filter the link carried and the source refused is a chip with its reason and a Clear",
    part: "QueryBar",
    given: { records: HOSTS, url: "status=melted&pool=gpu", parts: QUERY_BAR },
    steps: [
      {
        check: {
          refused: 1,
          controls: [["listitem", null, { textIncludes: "status" }]],
          shown: ['status: "melted" is not an option of "status".'],
        },
      },
      { press: ["button", "Clear status"] },
    ],
    expect: {
      url: "pool=gpu",
      refused: 0,
      requests: 1,
      saidOnce: ["Removed status."],
    },
  },
  {
    id: "BAR.INVALID.1",
    title: "Invalid text is explained below the field, with what still applies",
    part: "QueryBar",
    given: { records: HOSTS, query: "memory__gte=65536", parts: QUERY_BAR },
    steps: [
      { press: ["button", "64 GiB"] },
      { type: "16 GX", on: ["combobox", "Value for memory"] },
      { key: "Enter", on: ["combobox", "Value for memory"] },
    ],
    expect: {
      filter: ["memory gte 65536"],
      shown: [
        'Invalid: "GX" is not a unit; use MiB or GiB. The previous restriction still applies.',
      ],
      controls: [["combobox", "Value for memory", { invalid: true }]],
      absent: [["alert", null]],
    },
  },
  {
    id: "BAR.SEARCH.1",
    title:
      "Text that names no field searches; the start of a field's name searches too",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "web", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
      { check: { search: "web", filter: [] } },
      { type: "sta", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"] },
    ],
    expect: {
      search: "sta",
      filter: [],
      controls: [
        ["group", "Search for sta"],
        ["combobox", "Filter records", { value: "" }],
      ],
      saidOnce: [
        "Added Search for web. 2 records.",
        "Changed to Search for sta. 0 records.",
      ],
    },
  },
  {
    id: "BAR.REMOVE.1",
    title:
      "Backspace on the empty entry goes to the last chip, a second one removes it",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&pool=gpu",
      parts: QUERY_BAR,
    },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { key: "Backspace" },
      { check: { focus: ["button", "status"] } },
      { key: "Backspace" },
    ],
    expect: { filter: ["pool isAny gpu"], focus: ["button", "pool"] },
  },
  {
    id: "BAR.REMOVE.2",
    title: "Clear says what it did, with the count",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [{ press: ["button", "Clear filters and search"] }],
    expect: {
      filter: [],
      search: null,
      saidOnce: ["Cleared the filters and the search. 3 records."],
    },
  },
  {
    id: "BAR.KEYS.1",
    title:
      "The bar is one tab stop that arrows move; a typed letter on a chip goes to the entry",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [
      {
        check: {
          controls: [["combobox", "Filter records", { tabStop: true }]],
          counts: [
            [["button", null, { in: "status is deployed", tabStop: true }], 0],
          ],
        },
      },
      { focus: ["combobox", "Filter records"] },
      { key: "ArrowLeft" },
      {
        check: {
          controls: [
            ["button", "status", { tabStop: true, focused: true }],
            ["combobox", "Filter records", { tabStop: false }],
          ],
          counts: [
            [["button", null, { in: "status is deployed", tabStop: true }], 1],
          ],
        },
      },
      { key: "p" },
    ],
    expect: {
      focus: ["combobox", "Filter records"],
      controls: [["combobox", "Filter records", { value: "p" }]],
    },
  },
  {
    id: "BAR.KEYS.2",
    title: "Enter during text composition is left to the input method",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "web", on: ["combobox", "Filter records"] },
      { key: "Enter", on: ["combobox", "Filter records"], composing: true },
    ],
    expect: {
      search: null,
      controls: [["combobox", "Filter records", { value: "web" }]],
    },
  },
  {
    id: "BAR.HYDRATE.1",
    title: "Text typed before scripts ran is kept",
    part: "QueryBar",
    given: { records: HOSTS, url: "q=web", scripts: false, parts: QUERY_BAR },
    steps: [
      { type: "web db", on: ["searchbox", "Filter records"] },
      { hydrate: true },
    ],
    expect: {
      search: "web",
      controls: [["combobox", "Filter records", { value: "web db" }]],
    },
  },
  {
    id: "BAR.HYDRATE.2",
    title: "The button that replaces a remove link takes its focus",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "status=deployed",
      scripts: false,
      focus: ["link", "Remove status is deployed"],
      parts: QUERY_BAR,
    },
    steps: [{ hydrate: true }],
    expect: { focus: ["button", "Remove status is deployed"] },
  },
  {
    id: "BAR.REFUSED.2",
    title:
      "A refused link filter's reason stands below the field and is not said",
    part: "QueryBar",
    given: { records: HOSTS, url: "status=melted", parts: QUERY_BAR },
    steps: [],
    expect: {
      shown: ['status: "melted" is not an option of "status".'],
      refused: 1,
      said: [],
    },
  },
  {
    id: "BAR.REFUSED.3",
    title: "In memory a refused filter has a Clear too, which removes it",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=melted&pool=gpu",
      parts: QUERY_BAR,
    },
    steps: [
      {
        check: {
          refused: 1,
          controls: [["button", "Clear status", { disabled: false }]],
        },
      },
      { press: ["button", "Clear status"] },
    ],
    expect: {
      refused: 0,
      filter: ["pool isAny gpu"],
      absent: [["button", "Clear status"]],
    },
  },
  {
    id: "BAR.REFUSED.4",
    title:
      "Clearing the filters clears the refused ones too, by link before scripts and by button after",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "status__isNone=melted&pool=gpu&sort=nope",
      scripts: false,
      parts: QUERY_BAR,
    },
    steps: [
      {
        check: {
          controls: [
            ["link", "Clear filters and search", { href: "?page=1&size=50" }],
          ],
        },
      },
      { hydrate: true },
      { press: ["button", "Clear filters and search"] },
    ],
    expect: { refused: 0, filter: [], sort: [], url: "page=1&size=50" },
  },
  {
    id: "BAR.REFUSED.7",
    title:
      "The Clear of the last refused filter leads to the same query, by link before scripts and by button after",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "status=melted",
      scripts: false,
      parts: QUERY_BAR,
    },
    steps: [
      {
        check: {
          controls: [["link", "Clear status", { href: "?page=1&size=50" }]],
        },
      },
      { hydrate: true },
      { press: ["button", "Clear status"] },
    ],
    expect: { refused: 0, filter: [], url: "page=1&size=50" },
  },
  {
    id: "BAR.NOJS.2",
    title:
      "Without scripts each remove and the clear are links to the query without it",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "status=deployed&memory__gte=8192&memory__lte=65536&q=web",
      scripts: false,
      parts: QUERY_BAR,
    },
    steps: [],
    expect: {
      controls: [
        [
          "link",
          "Remove status is deployed",
          {
            hrefHas: {
              status: [],
              memory__gte: ["8192"],
              memory__lte: ["65536"],
              q: ["web"],
            },
          },
        ],
        [
          "link",
          "Remove memory at least 8 GiB and at most 64 GiB",
          {
            hrefHas: {
              status: ["deployed"],
              memory__gte: [],
              memory__lte: [],
              q: ["web"],
            },
          },
        ],
        [
          "link",
          "Clear filters and search",
          { hrefHas: { status: [], memory__gte: [], memory__lte: [], q: [] } },
        ],
      ],
    },
  },
  {
    id: "BAR.NOJS.4",
    title: "Without scripts Merge is a link to the merged query",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "memory__gte=131072&memory__lte=65536",
      scripts: false,
      parts: QUERY_BAR,
    },
    steps: [],
    expect: {
      controls: [
        [
          "link",
          "Merge the memory filters",
          { hrefHas: { memory__gte: ["65536"], memory__lte: ["131072"] } },
        ],
      ],
    },
  },
  {
    id: "BAR.NOJS.5",
    title:
      "In memory without scripts the query shows, and its chips and its clear do nothing",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&q=web",
      scripts: false,
      parts: QUERY_BAR,
    },
    steps: [],
    expect: {
      absent: [
        ["link", null],
        ["form", null],
      ],
      controls: [
        ["button", "Remove status is deployed", { disabled: true }],
        ["button", "Remove Search for web", { disabled: true }],
        ["button", "Clear filters and search", { disabled: true }],
        ["searchbox", "Filter records", { value: "web" }],
      ],
    },
  },
  {
    id: "BAR.REFUSED.5",
    title:
      "A change the source refuses keeps the clauses and is said with its reason",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&status__isAny__1=ready",
      refusing: { conjunct: "status isAny deployed,ready", reason: "no" },
      parts: QUERY_BAR,
    },
    steps: [{ press: ["button", "Merge the status filters"] }],
    expect: {
      filter: ["status isAny deployed", "status isAny ready"],
      saidOnce: ["No. The previous restriction still applies."],
    },
  },
  {
    id: "BAR.REMOVE.3",
    title:
      "A chip's remove control removes its clause, and the tab stop moves to the next chip",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&pool=gpu",
      parts: QUERY_BAR,
    },
    steps: [{ press: ["button", "Remove status is deployed"] }],
    expect: {
      absent: [["group", "status is deployed"]],
      filter: ["pool isAny gpu"],
      controls: [["button", "pool", { tabStop: true }]],
      counts: [[["button", null, { in: "pool is gpu", tabStop: true }], 1]],
    },
  },
  {
    id: "BAR.REMOVE.4",
    title: "The search's chip is removed by its own control",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed&q=web", parts: QUERY_BAR },
    steps: [{ press: ["button", "Remove Search for web"] }],
    expect: { search: null, filter: ["status isAny deployed"] },
  },
];

/** Where the bar's keys and presses put the focus, and what they apply. */
export const BAR_FOCUS_CASES: readonly ScenarioCase[] = [
  {
    id: "BAR.LIST.1",
    title: "Down in an open part skips the option the clause holds",
    part: "QueryBar",
    given: { records: HOSTS, url: "status=deployed", parts: QUERY_BAR },
    steps: [
      { press: ["button", "status"] },
      { key: "ArrowDown" },
      { key: "Enter" },
    ],
    expect: {
      filter: ["status isAny deployed"],
      focus: ["combobox", "Value for pool"],
      controls: [["button", "pool"]],
      absent: [["button", "status"]],
    },
  },
  {
    id: "BAR.LIST.2",
    title: "Pressing another chip drops the highlighted option",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "pool=gpu&status__isNone=ready",
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "is"] },
      { key: "ArrowDown" },
      { press: ["button", "status"] },
    ],
    expect: { filter: ["pool isAny gpu", "status isNone ready"] },
  },
  {
    id: "BAR.LIST.3",
    title: "Leaving the bar applies the highlighted option",
    part: "QueryBar",
    given: { records: HOSTS, url: "pool=gpu", parts: QUERY_BAR },
    steps: [{ press: ["button", "is"] }, { key: "ArrowDown" }, { leave: true }],
    expect: { filter: ["pool isNone gpu"] },
  },
  {
    id: "BAR.LIST.4",
    title: "Clear drops the option highlighted in the entry's list",
    part: "QueryBar",
    given: { records: HOSTS, url: "status=deployed", parts: QUERY_BAR },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { key: "ArrowDown" },
      { key: "ArrowDown" },
      { press: ["button", "Clear filters and search"] },
      { key: "Enter" },
    ],
    expect: { filter: [], focus: ["combobox", "Filter records"] },
  },
  {
    id: "BAR.LIST.5",
    title: "Focus that moves to the entry applies the highlighted option",
    part: "QueryBar",
    given: { records: HOSTS, url: "pool=gpu", parts: QUERY_BAR },
    steps: [
      { press: ["button", "is"] },
      { key: "ArrowDown" },
      { focus: ["combobox", "Filter records"] },
    ],
    expect: {
      filter: ["pool isNone gpu"],
      focus: ["combobox", "Filter records"],
    },
  },
  {
    id: "BAR.LIST.6",
    title: "Page Down and Page Up stop at the ends of the list",
    part: "QueryBar",
    given: { records: MACHINES, parts: QUERY_BAR },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { key: "PageDown" },
      { key: "PageDown" },
      { key: "Enter" },
      { check: { controls: [["combobox", "Operator for cores"]] } },
      { key: "Escape" },
      { key: "Escape" },
      { key: "PageDown" },
      { key: "PageUp" },
      { key: "PageUp" },
      { key: "Enter" },
    ],
    expect: { controls: [["combobox", "Operator for name"]] },
  },
  {
    id: "INPUT.LIST.1",
    title:
      "The entry's list opens on focus and closes on leaving, choosing nothing",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { focus: ["combobox", "Filter records"] },
      {
        check: {
          controls: [["combobox", "Filter records", { expanded: true }]],
        },
      },
      { key: "ArrowDown" },
      { leave: true },
    ],
    expect: {
      controls: [["combobox", "Filter records", { expanded: false }]],
      absent: [
        ["group", "status"],
        ["option", null],
      ],
    },
  },
  {
    id: "INPUT.LIST.4",
    title: "Escape closes the list until Down opens it again",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { key: "Escape" },
      {
        check: {
          controls: [["combobox", "Filter records", { expanded: false }]],
        },
      },
      { key: "ArrowDown" },
    ],
    expect: { controls: [["combobox", "Filter records", { expanded: true }]] },
  },
  {
    id: "INPUT.STATUS.1",
    title: "Text that no value matches is met by the input's own status",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "status", on: ["combobox", "Filter records"] },
      { key: "Enter" },
      { key: "Enter", on: ["combobox", "Operator for status"] },
      { type: "zz", on: ["combobox", "Value for status"] },
    ],
    expect: {
      absent: [["option", null]],
      controls: [["status", null, { text: "No matches" }]],
    },
  },
  {
    id: "CHIPS.LIST.1",
    title: "The chips are a named list, one item each",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&pool=gpu",
      parts: QUERY_BAR,
    },
    steps: [],
    expect: {
      counts: [
        [["list", "Applied filters"], 1],
        [["listitem", null, { in: "Applied filters" }], 2],
      ],
    },
  },
  {
    id: "BAR.FOCUS.1",
    title:
      "When another part removes the chip that has focus, focus goes to the entry",
    part: "QueryBar",
    given: { records: HOSTS, url: "pool=gpu&status=ready", parts: QUERY_BAR },
    steps: [{ focus: ["button", "pool"] }, { navigate: "status=ready" }],
    expect: { focus: ["combobox", "Filter records"] },
  },
  {
    id: "BAR.FOCUS.2",
    title: "Pressing the search's chip puts its text and focus in the entry",
    part: "QueryBar",
    given: { records: HOSTS, url: "q=web&status=ready", parts: QUERY_BAR },
    steps: [{ press: ["button", "web"] }],
    expect: {
      focus: ["combobox", "Filter records"],
      controls: [["combobox", "Filter records", { value: "web" }]],
    },
  },
  {
    id: "BAR.FOCUS.3",
    title:
      "Pressing a range's field while its lower bound is open puts focus in that bound",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "memory__gte=1024&memory__lte=65536",
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "memory"] },
      { check: { focus: ["combobox", "Lower bound for memory"] } },
      { press: ["button", "memory"] },
    ],
    expect: { focus: ["combobox", "Lower bound for memory"] },
  },
  {
    id: "BAR.FOCUS.4",
    title: "Focus on any part of another chip ends the open clause",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "status=deployed&name__contains=web",
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "deployed"] },
      { check: { focus: ["combobox", "Value for status"] } },
      { focus: ["button", "contains"] },
    ],
    expect: {
      filter: ["name contains web", "status isAny deployed"],
      absent: [["combobox", "Value for status"]],
      focus: ["button", "contains"],
    },
  },
  {
    id: "BAR.KEYS.4",
    title: "A character typed with Ctrl, Meta or Alt on a chip does nothing",
    part: "QueryBar",
    given: { records: HOSTS, url: "status=ready", parts: QUERY_BAR },
    steps: [{ focus: ["button", "status"] }, { key: "c", modified: true }],
    expect: {
      focus: ["button", "status"],
      controls: [["combobox", "Filter records", { value: "" }]],
    },
  },
  {
    id: "BAR.KEYS.5",
    title: "The arrows move from the entry to the last chip and back",
    part: "QueryBar",
    given: { records: HOSTS, url: "pool=gpu&status=ready", parts: QUERY_BAR },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { key: "ArrowLeft" },
      { check: { focus: ["button", "status"] } },
      { key: "ArrowLeft" },
      { check: { focus: ["button", "pool"] } },
      { key: "ArrowRight" },
      { key: "ArrowRight" },
    ],
    expect: { focus: ["combobox", "Filter records"] },
  },
  {
    id: "BAR.KEYS.9",
    title: "Where text runs right to left, the arrows go the way they point",
    part: "QueryBar",
    given: { records: HOSTS, url: "pool=gpu&status=ready", parts: QUERY_BAR },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { key: "ArrowRight", direction: "rtl" },
      { check: { focus: ["button", "status"] } },
      { key: "ArrowRight", direction: "rtl" },
      { check: { focus: ["button", "pool"] } },
      { key: "ArrowLeft", direction: "rtl" },
      { key: "ArrowLeft", direction: "rtl" },
      { check: { focus: ["combobox", "Filter records"] } },
      { type: "po", on: ["combobox", "Filter records"] },
      { key: "ArrowRight", direction: "rtl" },
    ],
    expect: { focus: ["combobox", "Filter records"] },
  },
  {
    id: "BAR.KEYS.8",
    title: "An arrow with Ctrl, Meta or Alt on a chip does nothing",
    part: "QueryBar",
    given: { records: HOSTS, url: "pool=gpu&status=ready", parts: QUERY_BAR },
    steps: [
      { focus: ["button", "status"] },
      { key: "ArrowLeft", modified: true },
      { check: { focus: ["button", "status"] } },
      { key: "ArrowRight", modified: true },
    ],
    expect: { focus: ["button", "status"] },
  },
  {
    id: "BAR.KEYS.10",
    title: "Tab past either end of a clause goes to the page's next control",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=ready",
      parts: [{ part: "Filters", primary: ["memory"] }, { part: "QueryBar" }],
    },
    steps: [
      { press: ["button", "ready"] },
      { key: "Tab", on: ["combobox", "Value for status"] },
      { check: { focus: ["button", "Clear filters and search"] } },
      { press: ["button", "status"] },
      { key: "Tab", shift: true, on: ["combobox", "Field"] },
    ],
    expect: {
      filter: ["status isAny ready"],
      focus: ["summary", "More filters"],
    },
  },
  {
    id: "BAR.KEYS.6",
    title: "Inside the entry's text the arrows stay in it",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [
      { type: "po", on: ["combobox", "Filter records"] },
      { key: "ArrowLeft" },
    ],
    expect: {
      controls: [
        ["combobox", "Filter records", { value: "po", focused: true }],
      ],
    },
  },
  {
    id: "BAR.KEYS.7",
    title: "Space picks the highlighted value and applies the clause",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [
      { press: ["button", "deployed"] },
      { key: "ArrowDown" },
      { key: "ArrowDown" },
      { key: " " },
    ],
    expect: { filter: ["status isAny ready"] },
  },
  {
    id: "BAR.FOCUS.5",
    title: "Merge pressed from outside the bar leaves the focus outside",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "memory__gte=65536&memory__lte=1024",
      parts: QUERY_BAR,
    },
    steps: [{ leave: true }, { press: ["button", "Merge the memory filters"] }],
    expect: { filter: ["memory gte 1024", "memory lte 65536"], focus: null },
  },
  {
    id: "BAR.EDIT.10",
    title:
      "An edit whose operator was typed over and whose values were left unpicked keeps the values it held",
    part: "QueryBar",
    given: { records: HOSTS, query: "status=deployed", parts: QUERY_BAR },
    steps: [
      { press: ["button", "is"] },
      { type: "≠", on: ["combobox", "Operator for status"] },
      { check: { focus: ["combobox", "Value for status"] } },
      { leave: true },
    ],
    expect: { filter: ["status isNone deployed"] },
  },
  {
    id: "BAR.SYMBOL.3",
    title: "A typed symbol waits while a longer one may continue it",
    part: "QueryBar",
    given: { records: HOSTS, parts: QUERY_BAR },
    steps: [
      { type: "memory", on: ["combobox", "Filter records"] },
      { key: "Enter" },
      { type: ">", on: ["combobox", "Operator for memory"] },
      {
        check: {
          focus: ["combobox", "Operator for memory"],
          absent: [["combobox", "Value for memory"]],
          said: [],
        },
      },
      { type: ">=", on: ["combobox", "Operator for memory"] },
    ],
    expect: {
      controls: [["button", "at least"]],
      focus: ["combobox", "Value for memory"],
      said: [],
    },
  },
  {
    id: "BAR.REFUSED.6",
    title:
      "A clause the source refuses as focus leaves is said with its reason",
    part: "QueryBar",
    given: {
      records: HOSTS,
      refusing: { conjunct: "status isAny ready", reason: "no" },
      parts: QUERY_BAR,
    },
    steps: [
      { focus: ["combobox", "Filter records"] },
      { press: ["option", "status"] },
      { press: ["option", "is any of"] },
      { press: ["option", "ready"] },
      { leave: true },
    ],
    expect: {
      filter: [],
      absent: [["combobox", "Value for status"]],
      saidOnce: ["No. The previous restriction still applies."],
    },
  },
  {
    id: "BAR.BUILD.13",
    title:
      "A clause the query already holds adds nothing and says nothing of it",
    part: "QueryBar",
    given: { records: HOSTS, query: "memory__gte=65536", parts: QUERY_BAR },
    steps: [
      { type: "memory", on: ["combobox", "Filter records"] },
      { key: "Enter" },
      { type: ">=64 GiB", on: ["combobox", "Operator for memory"] },
      { key: "Enter" },
    ],
    expect: {
      filter: ["memory gte 65536"],
      focus: ["combobox", "Filter records"],
      said: [],
      requests: 0,
    },
  },
];

/** The quick filters beside the bar. */
export const BAR_QUICK_CASES: readonly ScenarioCase[] = [
  {
    id: "BAR.QUICK.1",
    title: "Words choose one value at a time, and All clears",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [{ part: "QueryBar", quickFilters: ["status"] }],
    },
    steps: [
      { press: ["button", "ready"] },
      { press: ["button", "deployed"] },
      { press: ["button", "All"] },
    ],
    expect: {
      filter: [],
      controls: [["button", "All", { current: true }]],
      saidOnce: [
        "Added status is ready. 1 record.",
        "Changed to status is deployed. 1 record.",
        "Removed status is deployed. 3 records.",
      ],
    },
  },
  {
    id: "BAR.QUICK.4",
    title:
      "An excluding clause names the group and marks the excluded word, and All is not current",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status__isNone=broken",
      parts: [{ part: "QueryBar", quickFilters: ["status"] }],
    },
    steps: [],
    expect: {
      controls: [
        ["group", "status, none of 1"],
        ["button", "broken, excluded"],
        ["button", "All", { current: null }],
      ],
    },
  },
  {
    id: "BAR.QUICK.5",
    title: "A filter button says how many values its field holds",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "pool", arrangement: "button" }],
        },
      ],
    },
    steps: [{ press: ["button", "pool"] }, { press: ["checkbox", "gpu"] }],
    expect: {
      filter: ["pool isAny gpu"],
      controls: [["button", "pool, 1 applied", { expanded: true }]],
    },
  },
  {
    id: "BAR.QUICK.6",
    title:
      "Its panel lists each option with its count, and each tick applies at once",
    part: "QueryBar",
    given: {
      records: HOSTS,
      facets: ["status"],
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "status", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "status"] },
      {
        check: {
          controls: [
            ["group", "status is any of"],
            ["checkbox", "deployed, 1"],
            ["checkbox", "ready, 1"],
            ["checkbox", "broken, 1"],
          ],
        },
      },
      { press: ["checkbox", "deployed"] },
      { press: ["checkbox", "ready"] },
      { check: { filter: ["status isAny deployed,ready"] } },
      { press: ["checkbox", "deployed"] },
      { press: ["checkbox", "ready"] },
    ],
    expect: { filter: [] },
  },
  {
    id: "BAR.QUICK.18",
    title: "Its panel turns the choice into an exclusion, and clears it",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed",
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "status", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "status, 1 applied"] },
      { press: ["button", "Match none of these instead"] },
      { check: { filter: ["status isNone deployed"] } },
      { press: ["button", "Match any of these instead"] },
      { press: ["checkbox", "deployed"] },
    ],
    expect: { filter: [] },
  },
  {
    id: "BAR.QUICK.7",
    title:
      "Past ten options a search narrows them, says how many, and Up and Down move through the list",
    part: "QueryBar",
    given: {
      records: POOLS,
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "pool", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "pool"] },
      { type: " POOL-1 ", on: ["searchbox", "Search pool options"] },
      {
        check: {
          controls: [["status", null, { text: "3 options" }]],
          counts: [[["checkbox", null], 3]],
        },
      },
      { focus: ["searchbox", "Search pool options"] },
      { key: "ArrowDown" },
      { key: "ArrowDown" },
      { check: { focus: ["checkbox", "pool-11"] } },
      { key: "ArrowUp" },
    ],
    expect: { focus: ["checkbox", "pool-10"] },
  },
  {
    id: "BAR.QUICK.8",
    title:
      "A panel over the server's options says they load, then how many came",
    part: "QueryBar",
    given: {
      records: ZONES,
      manual: true,
      facets: ["zone"],
      operators: { zone: ["isAny"] },
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "zone", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "zone"] },
      { check: { controls: [["status", null, { text: "Loading options" }]] } },
      {
        answer: { rows: [], total: 12, facets: { zone: { east: 6, west: 6 } } },
      },
    ],
    expect: {
      controls: [
        ["status", null, { text: "2 options" }],
        ["checkbox", "east, 6"],
        ["checkbox", "west, 6"],
      ],
    },
  },
  {
    id: "BAR.QUICK.9",
    title:
      "A typed bound applies on Enter or on leaving, and an emptied one is removed",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "memory", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "memory"] },
      { type: "64 GiB", on: ["textbox", "memory from"] },
      { check: { filter: [] } },
      { key: "Enter", on: ["textbox", "memory from"] },
      {
        check: {
          filter: ["memory gte 65536"],
          controls: [
            [
              "textbox",
              "memory from",
              { value: "64 GiB", description: "Number, in MiB or GiB" },
            ],
          ],
        },
      },
      { type: "", on: ["textbox", "memory from"] },
      { leave: true },
    ],
    expect: { filter: [] },
  },
  {
    id: "BAR.QUICK.10",
    title:
      "A typed bound that does not read keeps the earlier one, and is said",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "memory__gte=65536",
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "memory", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "memory, 1 applied"] },
      { type: "lots", on: ["textbox", "memory from"] },
      { key: "Enter", on: ["textbox", "memory from"] },
    ],
    expect: {
      filter: ["memory gte 65536"],
      controls: [["textbox", "memory from", { invalid: true }]],
      saidOnce: ["The previous restriction still applies."],
    },
  },
  {
    id: "BAR.QUICK.19",
    title: "A bound typed in part applies nothing, and says what it waits for",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "memory", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "memory"] },
      { type: "64 G", on: ["textbox", "memory from"] },
      { key: "Enter", on: ["textbox", "memory from"] },
    ],
    expect: {
      filter: [],
      controls: [["textbox", "memory from", { invalid: true }]],
      saidOnce: ["Enter a value to apply this restriction."],
    },
  },
  {
    id: "BAR.QUICK.11",
    title:
      "A presence panel opens on its checked radio and applies each choice",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "owner__isSet=true",
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "owner", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "owner, 1 applied"] },
      { check: { focus: ["radio", "Has a value"] } },
      { press: ["radio", "Has no value"] },
      { check: { filter: ["owner isSet false"] } },
      { press: ["radio", "Any"] },
    ],
    expect: { filter: [] },
  },
  {
    id: "BAR.QUICK.12",
    title: "A text panel has one input per operator, each its own clause",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "name__startsWith=ex",
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "name", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "name, 1 applied"] },
      {
        check: {
          counts: [[["textbox", null], 6]],
          controls: [["textbox", "name starts with", { value: "ex" }]],
        },
      },
      { type: "web", on: ["textbox", "name contains"] },
      { key: "Enter", on: ["textbox", "name contains"] },
    ],
    expect: { filter: ["name contains web", "name startsWith ex"] },
  },
  {
    id: "BAR.QUICK.13",
    title: "A quick filter the source refuses is said with the source's reason",
    part: "QueryBar",
    given: {
      records: HOSTS,
      refusing: {
        conjunct: "status isAny ready",
        reason: "status is not filtered today",
      },
      parts: [{ part: "QueryBar", quickFilters: ["status"] }],
    },
    steps: [{ press: ["button", "ready"] }],
    expect: { filter: [], saidOnce: ["Status is not filtered today."] },
  },
  {
    id: "BAR.QUICK.14",
    title:
      "A panel stays open while its choices change; Escape closes it and gives the focus back",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "tags", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "tags"] },
      { check: { focus: ["checkbox", "ex-gpu"] } },
      { press: ["checkbox", "ex-gpu"] },
      {
        check: {
          controls: [["button", "tags, 1 applied", { expanded: true }]],
        },
      },
      { key: "Escape" },
    ],
    expect: {
      controls: [["button", "tags, 1 applied", { expanded: false }]],
      focus: ["button", "tags, 1 applied"],
    },
  },
  {
    id: "BUTTON.PANEL.2",
    title: "A press outside a panel closes it and keeps the focus there",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "tags", arrangement: "button" }],
        },
      ],
    },
    steps: [
      { press: ["button", "tags"] },
      { check: { controls: [["button", "tags", { expanded: true }]] } },
      { press: ["combobox", "Filter records"] },
    ],
    expect: {
      controls: [["button", "tags", { expanded: false }]],
      focus: ["combobox", "Filter records"],
    },
  },
  {
    id: "OPTIONS.GROUP.1",
    title: "The words are a group named by their field, one item per word",
    part: "QueryBar",
    given: {
      records: HOSTS,
      parts: [{ part: "QueryBar", quickFilters: ["status"] }],
    },
    steps: [],
    expect: {
      controls: [["group", "status"]],
      counts: [[["listitem", null, { in: "status" }], 4]],
    },
  },
  {
    id: "OPTIONS.MULTIPLE.1",
    title:
      "Where a record holds several values each word is pressed or not, never current",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "tags=ex-gpu",
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "tags", arrangement: "words" }],
        },
      ],
    },
    steps: [],
    expect: {
      controls: [
        ["button", "ex-gpu", { pressed: true, current: null }],
        ["button", "ex-ssd", { pressed: false, current: null }],
      ],
    },
  },
  {
    id: "BAR.QUICK.15",
    title:
      "Without scripts each word is a link to the query with its value, and All to the one without any",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "status=ready&pool=gpu&q=web",
      scripts: false,
      parts: [{ part: "QueryBar", quickFilters: ["status"] }],
    },
    steps: [],
    expect: {
      controls: [
        [
          "link",
          "deployed",
          { hrefHas: { status: ["deployed"], pool: ["gpu"], q: ["web"] } },
        ],
        [
          "link",
          "ready",
          {
            current: true,
            hrefHas: { status: ["ready"], pool: ["gpu"], q: ["web"] },
          },
        ],
        ["link", "All", { hrefHas: { status: [], pool: ["gpu"], q: ["web"] } }],
      ],
    },
  },
  {
    id: "BAR.QUICK.17",
    title: "In memory without scripts the words are text",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=ready",
      scripts: false,
      parts: [{ part: "QueryBar", quickFilters: ["status"] }],
    },
    steps: [],
    expect: {
      absent: [
        ["link", null],
        ["button", "deployed"],
        ["button", "ready"],
      ],
      controls: [["listitem", null, { textIncludes: "deployed" }]],
    },
  },
];

/** The bar where the page is narrow, and its sheet. */
export const BAR_NARROW_CASES: readonly ScenarioCase[] = [
  {
    id: "BAR.NARROW.1",
    title:
      "Narrow, a summary button counts the filters and opens them in a sheet",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&memory__gte=1024&memory__lte=4096",
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [{ press: ["button", "Filters, 2 applied"] }],
    expect: { controls: [["dialog", "Filter records", { open: true }]] },
  },
  {
    id: "BAR.NARROW.2",
    title: "Widening closes the sheet and puts focus on the entry",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed",
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [{ press: ["button", "Filters, 1 applied"] }, { resize: 1024 }],
    expect: {
      absent: [["dialog", "Filter records"]],
      focus: ["combobox", "Filter records"],
    },
  },
  {
    id: "BAR.NARROW.3",
    title: "Escape closes the sheet, gives the focus back and adds no history",
    part: "QueryBar",
    given: {
      records: HOSTS,
      url: "status=deployed&memory__gte=1024",
      width: 360,
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Filters, 2 applied"] },
      { check: { controls: [["dialog", "Filter records", { open: true }]] } },
      { key: "Escape" },
    ],
    expect: {
      absent: [["dialog", null]],
      focus: ["button", "Filters, 2 applied"],
      history: [],
    },
  },
  {
    id: "BAR.NARROW.5",
    title: "Narrow, the entry searches only: it offers no field",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { type: "status", on: ["combobox", "Search records"] },
      { check: { absent: [["option", null]] } },
      { key: "Enter", on: ["combobox", "Search records"] },
    ],
    expect: { search: "status", absent: [["combobox", "Operator for status"]] },
  },
  {
    id: "BAR.NARROW.6",
    title: "The narrow entry keeps the search; wide, a chip takes it",
    part: "QueryBar",
    given: { records: HOSTS, query: "q=web", width: 320, parts: QUERY_BAR },
    steps: [
      {
        check: { controls: [["combobox", "Search records", { value: "web" }]] },
      },
      { resize: 1024 },
    ],
    expect: {
      controls: [
        ["combobox", "Filter records", { value: "" }],
        ["group", "Search for web"],
      ],
    },
  },
  {
    id: "BAR.NARROW.7",
    title:
      "The sheet holds the applied chips, the filters, Clear all and the live count",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&memory__gte=8192&memory__lte=65536",
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [{ press: ["button", "Filters, 2 applied"] }],
    expect: {
      controls: [
        ["list", "Applied filters", { in: "Filter records" }],
        ["button", "Remove status is deployed", { in: "Filter records" }],
        [
          "button",
          "Remove memory at least 8 GiB and at most 64 GiB",
          { in: "Filter records" },
        ],
        ["group", "Filters", { in: "Filter records" }],
        ["button", "Clear all", { in: "Filter records" }],
        ["button", "Show 1 result", { in: "Filter records" }],
      ],
    },
  },
  {
    id: "BAR.NARROW.8",
    title:
      "Removing a chip in the sheet moves focus to the next, else the one before, else the first filter",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&pool=gpu",
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Filters, 2 applied"] },
      {
        press: [
          "button",
          "Remove status is deployed",
          { in: "Filter records" },
        ],
      },
      {
        check: {
          controls: [
            [
              "button",
              "Remove pool is gpu",
              { in: "Filter records", focused: true },
            ],
          ],
        },
      },
      { press: ["button", "Remove pool is gpu", { in: "Filter records" }] },
    ],
    expect: {
      filter: [],
      controls: [
        ["checkbox", "deployed", { in: "Filter records", focused: true }],
      ],
    },
  },
  {
    id: "BAR.NARROW.9",
    title:
      "Add filter walks field, operator and values, and focus goes to the new chip's Remove",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "status"] },
      { press: ["option", "is any of"] },
      { press: ["option", "ready"] },
      { press: ["button", "Add", { in: "Filter records" }] },
    ],
    expect: {
      filter: ["status isAny ready"],
      controls: [
        [
          "button",
          "Remove status is ready",
          { in: "Filter records", focused: true },
        ],
      ],
      saidOnce: ["Added status is ready."],
    },
  },
  {
    id: "BAR.NARROW.17",
    title: "In the walk arrows and Enter choose too",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { key: "ArrowDown" },
      { key: "Enter" },
      { check: { controls: [["option", "is any of"]] } },
      { key: "Enter" },
      { key: " " },
      { press: ["button", "Add", { in: "Filter records" }] },
    ],
    expect: { filter: ["pool isAny default"] },
  },
  {
    id: "BAR.NARROW.18",
    title: "Home and End reach either end of a step, and the ends hold",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      {
        check: {
          controls: [["option", "status", { focused: true, tabStop: true }]],
        },
      },
      { key: "ArrowUp" },
      { check: { focus: ["option", "status"] } },
      { key: "End" },
      { key: "ArrowDown" },
      { check: { focus: ["option", "seen"] } },
      { key: "Home" },
    ],
    expect: { focus: ["option", "status"], filter: [] },
  },
  {
    id: "BAR.NARROW.19",
    title:
      "Each step taken is said, and Back says the step it returns to, on what was chosen",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "pool"] },
      { press: ["option", "is none of"] },
      { press: ["button", "Back", { in: "Filter records" }] },
    ],
    expect: {
      controls: [["option", "is none of", { selected: true, focused: true }]],
      said: [
        "Choose a field",
        "pool chosen. Choose an operator for pool.",
        "is none of chosen. Choose a value for pool.",
        "Choose an operator for pool",
      ],
    },
  },
  {
    id: "BAR.NARROW.20",
    title: "Space and a press toggle several values, each saying whether it is",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "status"] },
      { press: ["option", "is any of"] },
      { key: " " },
      { press: ["option", "broken"] },
      {
        check: {
          controls: [
            ["option", "deployed", { selected: true }],
            ["option", "ready", { selected: false }],
            ["option", "broken", { selected: true }],
          ],
        },
      },
      { press: ["option", "deployed"] },
      { press: ["button", "Add", { in: "Filter records" }] },
    ],
    expect: { filter: ["status isAny broken"] },
  },
  {
    id: "BAR.NARROW.21",
    title:
      "A typed value that cannot apply says why and stays; a good one goes in by Enter",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "memory"] },
      { press: ["option", "at least, ≥"] },
      {
        check: {
          controls: [["textbox", "Value for memory", { focused: true }]],
        },
      },
      { press: ["button", "Add", { in: "Filter records" }] },
      {
        check: {
          controls: [["textbox", "Value for memory", { invalid: true }]],
          saidOnce: ["Enter a value to apply this restriction."],
        },
      },
      { type: "lots", on: ["textbox", "Value for memory"] },
      {
        check: {
          hidden: ["Enter a value to apply this restriction."],
        },
      },
      { key: "Enter", on: ["textbox", "Value for memory"] },
      {
        check: {
          filter: [],
          controls: [["textbox", "Value for memory", { invalid: true }]],
        },
      },
      { type: "4 GiB", on: ["textbox", "Value for memory"] },
      { key: "Enter", on: ["textbox", "Value for memory"], composing: true },
      { check: { filter: [] } },
      { key: "Enter", on: ["textbox", "Value for memory"] },
    ],
    expect: {
      filter: ["memory gte 4096"],
      absent: [["textbox", "Value for memory"]],
    },
  },
  {
    id: "BAR.NARROW.22",
    title: "Add with no value chosen asks for one, and stays",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "status"] },
      { press: ["option", "is any of"] },
      { press: ["button", "Add", { in: "Filter records" }] },
    ],
    expect: {
      filter: [],
      controls: [["option", "deployed"]],
      shown: ["Enter a value to apply this restriction."],
      saidOnce: ["Enter a value to apply this restriction."],
    },
  },
  {
    id: "BAR.NARROW.23",
    title: "Presence is added at its operator, which brings its value",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "owner"] },
      { press: ["option", "has a value"] },
    ],
    expect: { filter: ["owner isSet true"], absent: [["listbox", null]] },
  },
  {
    id: "BAR.NARROW.24",
    title: "A bound that joins a range puts focus on the range's chip",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "memory__gte=1024",
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Filters, 1 applied"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "memory"] },
      { press: ["option", "at most, ≤"] },
      { type: "4 GiB", on: ["textbox", "Value for memory"] },
      { key: "Enter", on: ["textbox", "Value for memory"] },
    ],
    expect: {
      filter: ["memory gte 1024", "memory lte 4096"],
      focus: ["button", "Remove memory at least 1 GiB and at most 4 GiB"],
    },
  },
  {
    id: "BAR.NARROW.25",
    title:
      "A filter the query holds is written no more, and its chip is focused",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=ready",
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Filters, 1 applied"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "status"] },
      { press: ["option", "is any of"] },
      { press: ["option", "ready"] },
      { press: ["button", "Add", { in: "Filter records" }] },
    ],
    expect: {
      filter: ["status isAny ready"],
      requests: 0,
      focus: ["button", "Remove status is ready"],
    },
  },
  {
    id: "BAR.NARROW.26",
    title:
      "A filter the source refuses is not added: the step says why and stays",
    part: "QueryBar",
    given: {
      records: HOSTS,
      refusing: {
        conjunct: "status isAny ready",
        reason: "Status cannot be filtered now.",
      },
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "status"] },
      { press: ["option", "is any of"] },
      { press: ["option", "ready"] },
      { press: ["button", "Add", { in: "Filter records" }] },
    ],
    expect: {
      filter: [],
      controls: [["option", "ready", { selected: true }]],
      shown: ["Status cannot be filtered now."],
    },
  },
  {
    id: "BAR.NARROW.27",
    title:
      "Options the source lists are awaited on the list, then take the focus",
    part: "QueryBar",
    given: {
      records: ZONES,
      manual: true,
      facets: ["zone"],
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "zone"] },
      { press: ["option", "is any of"] },
      {
        check: {
          controls: [
            [
              "listbox",
              "Choose a value for zone",
              { busy: true, focused: true },
            ],
          ],
          shown: ["Loading suggestions"],
        },
      },
      {
        answer: {
          rows: [],
          total: 5,
          facets: { zone: { north: 3, south: 2 } },
        },
      },
    ],
    expect: {
      controls: [
        ["option", "north, 3 records", { focused: true }],
        ["option", "south, 2 records"],
      ],
      hidden: ["Loading suggestions"],
    },
  },
  {
    id: "BAR.NARROW.28",
    title: "A change in the sheet's filters form says the results it brings",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["checkbox", "ready", { in: "Filter records" }] },
    ],
    expect: {
      filter: ["status isAny ready"],
      said: ["Updated the results. 1 record."],
    },
  },
  {
    id: "BAR.NARROW.15",
    title: "Back goes from the operators to the fields",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { press: ["option", "status"] },
      { check: { controls: [["option", "is any of"]] } },
      { press: ["button", "Back", { in: "Filter records" }] },
    ],
    expect: {
      filter: [],
      controls: [["option", "pool"]],
      absent: [["option", "is any of"]],
    },
  },
  {
    id: "BAR.NARROW.16",
    title:
      "Close and Show results both put the sheet away and keep its filters",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed",
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Filters, 1 applied"] },
      { press: ["button", "Close filters"] },
      {
        check: {
          absent: [["dialog", null]],
          focus: ["button", "Filters, 1 applied"],
        },
      },
      { press: ["button", "Filters, 1 applied"] },
      { press: ["button", "Show 1 result"] },
    ],
    expect: {
      absent: [["dialog", null]],
      filter: ["status isAny deployed"],
      focus: ["button", "Filters, 1 applied"],
    },
  },
  {
    id: "BAR.NARROW.10",
    title: "Clear all clears the filters and keeps the search",
    part: "QueryBar",
    given: {
      records: HOSTS,
      query: "status=deployed&q=web",
      width: 320,
      parts: QUERY_BAR,
    },
    steps: [
      { press: ["button", "Filters, 1 applied"] },
      { press: ["button", "Clear all", { in: "Filter records" }] },
    ],
    expect: {
      filter: [],
      search: "web",
      controls: [
        ["checkbox", "deployed", { in: "Filter records", focused: true }],
      ],
      saidOnce: ["Cleared the filters."],
    },
  },
  {
    id: "BAR.NARROW.11",
    title: "Escape inside the walk leaves the walk and keeps the sheet open",
    part: "QueryBar",
    given: { records: HOSTS, width: 320, parts: QUERY_BAR },
    steps: [
      { press: ["button", "Filters"] },
      { press: ["button", "Add filter", { in: "Filter records" }] },
      { key: "Escape" },
    ],
    expect: {
      controls: [
        ["dialog", "Filter records", { open: true }],
        ["button", "Add filter", { in: "Filter records", focused: true }],
      ],
    },
  },
  {
    id: "BAR.NARROW.13",
    title: "Showing the sheet closes an open quick filter panel",
    part: "QueryBar",
    given: {
      records: HOSTS,
      width: 320,
      parts: [
        {
          part: "QueryBar",
          quickFilters: [{ field: "pool", arrangement: "button" }],
        },
      ],
    },
    steps: [{ press: ["button", "pool"] }, { press: ["button", "Filters"] }],
    expect: {
      controls: [
        ["dialog", "Filter records", { open: true }],
        ["button", "pool", { expanded: false }],
      ],
    },
  },
];
