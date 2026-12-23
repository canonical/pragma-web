/** The cases of the search, the filters, the sort panel, the pages and the views. */

import {
  FILTERS,
  FLEET,
  JOBS,
  LABELLED_JOBS,
  MACHINE_VIEWS,
  MACHINES,
  PAGINATION,
  SAVED_VIEWS,
  SEARCH,
  SORT_PANEL,
  ZONES,
} from "./fixtures.js";
import type { CaseStep, ScenarioCase } from "./types.js";

/** The search input. */
export const SEARCH_CASES: readonly ScenarioCase[] = [
  {
    id: "SEARCH.TYPE.1",
    title:
      "Every edit applies as typed and replaces the history entry; emptied, there is no search",
    part: "Search",
    given: {
      records: JOBS,
      manual: true,
      url: "page=1&size=50",
      parts: SEARCH,
    },
    steps: [
      { type: "w", on: ["searchbox", "Search jobs"] },
      { type: "we", on: ["searchbox", "Search jobs"] },
      { check: { search: "we" } },
      { type: "", on: ["searchbox", "Search jobs"] },
    ],
    expect: { search: null, history: ["replace", "replace", "replace"] },
  },
  {
    id: "SEARCH.BACK.1",
    title: "Back puts the applied search in the input",
    part: "Search",
    given: {
      records: JOBS,
      manual: true,
      url: "q=web&page=1&size=50",
      parts: SEARCH,
    },
    steps: [
      { navigate: "page=1&size=50" },
      { check: { controls: [["searchbox", "Search jobs", { value: "" }]] } },
      { navigate: "q=api&page=1&size=50" },
    ],
    expect: { controls: [["searchbox", "Search jobs", { value: "api" }]] },
  },
  {
    id: "SEARCH.NAME.1",
    title:
      "One native search input named by its label, in a search landmark without a name",
    part: "Search",
    given: { records: JOBS, manual: true, parts: SEARCH },
    steps: [],
    expect: {
      counts: [[["searchbox", null], 1]],
      controls: [
        ["search", null],
        ["searchbox", "Search jobs"],
      ],
    },
  },
  {
    id: "SEARCH.FORM.3",
    title: "Once scripts run a submission changes nothing",
    part: "Search",
    given: {
      records: JOBS,
      manual: true,
      url: "q=web&page=1&size=50",
      parts: SEARCH,
    },
    steps: [{ key: "Enter", on: ["searchbox", "Search jobs"] }],
    expect: { search: "web", history: [], requests: 0 },
  },
  {
    id: "SEARCH.FORM.5",
    title:
      "With an address the search's button applies what was typed, in place",
    part: "Search",
    given: { records: JOBS, url: "status=failed&page=2", parts: SEARCH },
    steps: [
      { type: "web", on: ["searchbox", "Search jobs"] },
      { press: ["button", "Search"] },
    ],
    expect: { search: "web", page: 1 },
  },
  {
    id: "SEARCH.OFFER.1",
    title:
      "Over a source that cannot search, the part refuses to mount and says why",
    part: "Search",
    given: { records: JOBS, manual: true, searchable: false, parts: SEARCH },
    steps: [],
    expect: { mountFails: "requires a source that declares search" },
  },
];

/** The filter controls. */
export const FILTER_CASES: readonly ScenarioCase[] = [
  {
    id: "FILTERS.OFFER.1",
    title: "Only the operators the source declares get a control",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      operators: { status: ["isAny"], cpu: ["gte"] },
      parts: FILTERS,
    },
    steps: [],
    expect: {
      controls: [
        ["group", "status is any of"],
        ["spinbutton", "cpu from"],
      ],
      absent: [
        ["spinbutton", "cpu to"],
        ["group", "owner"],
        ["textbox", "name contains"],
      ],
    },
  },
  {
    id: "FILTERS.CHOICES.1",
    title:
      "Checkboxes edit one any-of set; clearing the last removes the filter",
    part: "Filters",
    given: { records: JOBS, manual: true, parts: FILTERS },
    steps: [
      { press: ["checkbox", "failed"] },
      { press: ["checkbox", "ready"] },
      { check: { filter: ["status isAny failed,ready"] } },
      { press: ["checkbox", "failed"] },
      { press: ["checkbox", "ready"] },
    ],
    expect: { filter: [] },
  },
  {
    id: "FILTERS.CHOICES.2",
    title: "A none-of move is one step, and focus goes to the filters",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      query: "status=failed",
      parts: FILTERS,
    },
    steps: [{ press: ["button", "Match none of these instead"] }],
    expect: {
      filter: ["status isNone failed"],
      requests: 1,
      focus: ["group", "Filters"],
    },
  },
  {
    id: "FILTERS.CHOICES.3",
    title: "When a focused control leaves the page, focus goes to the filters",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      query: "status__isNone=failed",
      parts: FILTERS,
    },
    steps: [{ press: ["checkbox", "failed", { in: "status is none of" }] }],
    expect: {
      filter: [],
      absent: [["group", "status is none of"]],
      focus: ["group", "Filters"],
    },
  },
  {
    id: "FILTERS.CHOICES.4",
    title: "Match any turns an exclusion back into a choice",
    part: "Filters",
    given: { records: JOBS, query: "status__isNone=failed", parts: FILTERS },
    steps: [{ press: ["button", "Match any of these instead"] }],
    expect: { filter: ["status isAny failed"] },
  },
  {
    id: "FILTERS.BOUND.1",
    title: "An invalid bound says why and that the earlier one still applies",
    part: "Filters",
    given: { records: JOBS, manual: true, query: "cpu__gte=4", parts: FILTERS },
    steps: [{ type: "99", on: ["spinbutton", "cpu from"] }],
    expect: {
      filter: ["cpu gte 4"],
      controls: [
        [
          "spinbutton",
          "cpu from",
          {
            value: "99",
            invalid: true,
            description:
              "99 is above the maximum of 64. The previous restriction still applies.",
          },
        ],
      ],
      said: [],
    },
  },
  {
    id: "FILTERS.BOUND.2",
    title: "Clear appears only once a bound applies",
    part: "Filters",
    given: { records: JOBS, manual: true, parts: FILTERS },
    steps: [
      { check: { absent: [["button", "Clear cpu from"]] } },
      { type: "4", on: ["spinbutton", "cpu from"] },
      { press: ["button", "Clear cpu from"] },
    ],
    expect: { filter: [], absent: [["button", "Clear cpu from"]] },
  },
  {
    id: "FILTERS.BOUND.3",
    title: "Each bound of a range is written and cleared by its own control",
    part: "Filters",
    given: {
      records: JOBS,
      query: "cpu__gte=4&updated__gte=2026-01-01",
      parts: FILTERS,
    },
    steps: [
      { type: "16", on: ["spinbutton", "cpu to"] },
      { leave: true },
      {
        check: {
          filter: ["cpu gte 4", "cpu lte 16", "updated gte 2026-01-01"],
        },
      },
      { press: ["button", "Clear updated from"] },
    ],
    expect: { filter: ["cpu gte 4", "cpu lte 16"] },
  },
  {
    id: "FILTERS.TEXT.1",
    title:
      "Text applies as it is typed, and its clear empties the input and takes the focus back to it",
    part: "Filters",
    given: { records: JOBS, manual: true, parts: FILTERS },
    steps: [
      { type: "web", on: ["textbox", "name contains"] },
      { check: { filter: ["name contains web"] } },
      { press: ["button", "Clear name contains"] },
    ],
    expect: {
      filter: [],
      controls: [["textbox", "name contains", { value: "" }]],
      focus: ["textbox", "name contains"],
    },
  },
  {
    id: "FILTERS.COUNTS.1",
    title: "A count describes its option and never renames it",
    part: "Filters",
    given: { records: JOBS, facets: ["status", "cpu"], parts: FILTERS },
    steps: [],
    expect: {
      controls: [
        ["checkbox", "failed", { description: "2" }],
        ["checkbox", "ready", { description: "1" }],
        ["checkbox", "cancelled", { description: "0" }],
        ["spinbutton", "cpu from", { description: "Lowest: 4" }],
      ],
    },
  },
  {
    id: "FILTERS.COUNTS.2",
    title: "Counts leave while the answer is not the applied query's",
    part: "Filters",
    given: { records: JOBS, manual: true, facets: ["status"], parts: FILTERS },
    steps: [
      {
        answer: {
          rows: ["a", "b"],
          total: 2,
          facets: { status: { failed: 2 } },
        },
      },
      { check: { controls: [["checkbox", "failed", { description: "2" }]] } },
      { press: ["checkbox", "ready"] },
    ],
    expect: { controls: [["checkbox", "failed", { description: null }]] },
  },
  {
    id: "FILTERS.PRIMARY.1",
    title: "Fields not marked primary stand under More filters",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      parts: [{ part: "Filters", primary: ["owner", "status"] }],
    },
    steps: [
      { check: { absent: [["spinbutton", "cpu from"]] } },
      { press: ["summary", "More filters"] },
    ],
    expect: {
      controls: [
        ["group", "owner"],
        ["checkbox", "failed"],
        ["spinbutton", "cpu from", { in: "More filters" }],
      ],
    },
  },
  {
    id: "FILTERS.REFUSED.1",
    title:
      "Each refused filter of a link gives its reason; only those that hold the query back offer Clear",
    part: "Filters",
    given: {
      records: LABELLED_JOBS,
      manual: true,
      url: "status=melted&sort=nope__desc&q=a&q=b",
      parts: FILTERS,
    },
    steps: [],
    expect: {
      shown: [
        'Status: "melted" is not an option of "status".',
        'Sort: "nope" is not a field of this collection.',
        'Search: "q" takes one value; the extra values were ignored.',
      ],
      controls: [
        ["button", "Clear Status"],
        ["button", "Clear Search"],
      ],
      absent: [["button", "Clear Sort"]],
    },
  },
  {
    id: "FILTERS.REFUSED.2",
    title:
      "Clear hands focus to the next Clear, then to the filters, and the last one runs the query",
    part: "Filters",
    given: {
      records: LABELLED_JOBS,
      manual: true,
      url: "status=melted&cpu__gte=lots",
      parts: FILTERS,
    },
    steps: [
      { press: ["button", "Clear Status"] },
      { check: { focus: ["button", "Clear CPU"] } },
      { press: ["button", "Clear CPU"] },
    ],
    expect: {
      requests: 1,
      focus: ["group", "Filters"],
      absent: [["list", "Not applied from the link"]],
    },
  },
  {
    id: "FILTERS.REFUSED.4",
    title:
      "The Clear of the last refused filter leads to the same query, by link before scripts and by button after",
    part: "Filters",
    given: {
      records: LABELLED_JOBS,
      url: "status=melted",
      scripts: false,
      parts: FILTERS,
    },
    steps: [
      {
        check: {
          controls: [["link", "Clear Status", { href: "?page=1&size=50" }]],
        },
      },
      { hydrate: true },
      { press: ["button", "Clear Status"] },
    ],
    expect: { refused: 0, filter: [], url: "page=1&size=50" },
  },
  {
    id: "FILTERS.PRESENCE.1",
    title: "A presence field is three radios: any, has a value, has no value",
    part: "Filters",
    given: { records: JOBS, manual: true, parts: FILTERS },
    steps: [
      { press: ["radio", "Has no value", { in: "owner" }] },
      { check: { filter: ["owner isSet false"] } },
      { press: ["radio", "Has a value", { in: "owner" }] },
      { check: { filter: ["owner isSet true"] } },
      { press: ["radio", "Any", { in: "owner" }] },
    ],
    expect: {
      filter: [],
      controls: [["radio", "Any", { in: "owner", checked: true }]],
    },
  },
  {
    id: "FILTERS.PRESENCE.2",
    title: "Arrow keys apply each presence choice they reach",
    part: "Filters",
    given: { records: JOBS, query: "owner__isSet=true", parts: FILTERS },
    steps: [
      { key: "ArrowDown", on: ["radio", "Has a value", { in: "owner" }] },
    ],
    expect: {
      filter: ["owner isSet false"],
      controls: [
        [
          "radio",
          "Has no value",
          { in: "owner", checked: true, focused: true },
        ],
      ],
    },
  },
  {
    id: "FILTERS.REFUSED.3",
    title:
      "A bound the source refuses is invalid, with the source's reason as a sentence",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      refusing: {
        conjunct: "cpu gte 48",
        reason: "this source counts cores up to 32",
      },
      parts: FILTERS,
    },
    steps: [
      { type: "48", on: ["spinbutton", "cpu from"] },
      {
        check: {
          filter: [],
          controls: [["spinbutton", "cpu from", { invalid: true }]],
          shown: ["This source counts cores up to 32."],
        },
      },
      { type: "4", on: ["spinbutton", "cpu from"] },
      { type: "48", on: ["spinbutton", "cpu from"] },
    ],
    expect: {
      filter: ["cpu gte 4"],
      shown: [
        "This source counts cores up to 32. The previous restriction still applies.",
      ],
    },
  },
  {
    id: "FILTERS.UNDECLARED.1",
    title:
      "A restriction the source does not declare shows only while it stands, and only to be cleared",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      operators: {},
      parts: FILTERS,
    },
    steps: [
      { check: { absent: [["spinbutton", "cpu to"]] } },
      { adopt: [{ field: "cpu", operator: "lte", operands: [8] }] },
      {
        check: {
          controls: [["spinbutton", "cpu to", { readonly: true, value: "8" }]],
        },
      },
      { press: ["button", "Clear cpu to"] },
    ],
    expect: { filter: [], absent: [["spinbutton", "cpu to"]] },
  },
  {
    id: "FILTERS.UNDECLARED.2",
    title: "Undeclared choices can be cleared but none can be added",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      operators: {},
      parts: FILTERS,
    },
    steps: [
      {
        adopt: [
          { field: "status", operator: "isAny", operands: ["failed"] },
          { field: "owner", operator: "isSet", operands: [true] },
        ],
      },
      {
        check: {
          controls: [
            ["checkbox", "failed", { disabled: false }],
            ["checkbox", "cancelled", { disabled: true }],
            ["radio", "Any", { in: "owner", disabled: false }],
            ["radio", "Has no value", { in: "owner", disabled: true }],
          ],
        },
      },
      { press: ["checkbox", "failed"] },
    ],
    expect: { filter: [] },
  },
  {
    id: "FILTERS.SERVER.1",
    title:
      "A choice without declared options lists those its facet gives, and keeps one a later answer drops",
    part: "Filters",
    given: {
      records: ZONES,
      manual: true,
      facets: ["zone"],
      operators: { zone: ["isAny", "isNone"] },
      parts: FILTERS,
    },
    steps: [
      { answer: { rows: [], total: 0, facets: { zone: { eu: 1, us: 1 } } } },
      {
        check: {
          controls: [
            ["checkbox", "eu"],
            ["checkbox", "us"],
          ],
        },
      },
      { refresh: true },
      { answer: { rows: [], total: 0, facets: { zone: { eu: 2 } } } },
    ],
    expect: {
      controls: [
        ["checkbox", "eu", { description: "2" }],
        ["checkbox", "us", { description: "0" }],
      ],
    },
  },
  {
    id: "FILTERS.SERVER.2",
    title: "After a failure the server's options stay, without counts",
    part: "Filters",
    given: {
      records: ZONES,
      manual: true,
      facets: ["zone"],
      operators: { zone: ["isAny", "isNone"] },
      parts: FILTERS,
    },
    steps: [
      { answer: { rows: [], total: 0, facets: { zone: { eu: 2, us: 1 } } } },
      { press: ["checkbox", "eu"] },
      { answer: { failed: "offline" } },
    ],
    expect: {
      controls: [
        ["checkbox", "eu", { checked: true, description: null }],
        ["checkbox", "us", { description: null }],
      ],
    },
  },
  {
    id: "FILTERS.SERVER.3",
    title:
      "A choice whose options are the server's has no control until something lists them",
    part: "Filters",
    given: {
      records: ZONES,
      manual: true,
      facets: ["zone"],
      operators: { zone: ["isAny", "isNone"] },
      parts: FILTERS,
    },
    steps: [],
    expect: {
      absent: [
        ["checkbox", null],
        ["group", "zone is any of"],
      ],
    },
  },
  {
    id: "FILTERS.TEXT.2",
    title:
      "One text input per field, matching by the operator chosen beside it",
    part: "Filters",
    given: { records: JOBS, manual: true, parts: FILTERS },
    steps: [
      { type: "name starts with", on: ["combobox", "How name matches"] },
      { type: "we", on: ["textbox", "name starts with"] },
    ],
    expect: {
      filter: ["name startsWith we"],
      counts: [[["textbox", null], 1]],
    },
  },
  {
    id: "FILTERS.TEXT.3",
    title:
      "Each standing text operator has its own control, and a moved one keeps focus where it lands",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      query: "name__contains=web&name__endsWith=01",
      parts: FILTERS,
    },
    steps: [
      { check: { counts: [[["combobox", "How name matches"], 2]] } },
      { focus: ["combobox", "How name matches", { value: "name ends with" }] },
      {
        type: "name is",
        on: ["combobox", "How name matches", { value: "name ends with" }],
      },
    ],
    expect: {
      filter: ["name contains web", "name is 01"],
      controls: [
        ["combobox", "How name matches", { value: "name is", focused: true }],
      ],
    },
  },
  {
    id: "FILTERS.PRIMARY.2",
    title: "A restricted field shows beside the primary ones",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      query: "cpu__gte=4",
      parts: [{ part: "Filters", primary: ["status"] }],
    },
    steps: [],
    expect: {
      controls: [["spinbutton", "cpu from", { value: "4" }]],
      absent: [["textbox", "name contains"]],
    },
  },
  {
    id: "FILTERS.PRIMARY.3",
    title:
      "A control typed into inside More filters stays there, with its focus, until the disclosure closes",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      parts: [{ part: "Filters", primary: ["status"] }],
    },
    steps: [
      { press: ["summary", "More filters"] },
      { focus: ["spinbutton", "cpu from"] },
      { type: "4", on: ["spinbutton", "cpu from"] },
      {
        check: {
          filter: ["cpu gte 4"],
          focus: ["spinbutton", "cpu from"],
          controls: [["spinbutton", "cpu from", { in: "More filters" }]],
        },
      },
      { press: ["summary", "More filters"] },
    ],
    expect: {
      controls: [["spinbutton", "cpu from", { in: "Filters", value: "4" }]],
      absent: [["spinbutton", "cpu from", { in: "More filters" }]],
    },
  },
  {
    id: "FILTERS.FURTHER.1",
    title:
      "A second restriction of the same field and operator is a read-only row with its own Clear",
    part: "Filters",
    given: {
      records: LABELLED_JOBS,
      manual: true,
      url: "cpu__gte=8&cpu__gte__1=4",
      parts: FILTERS,
    },
    steps: [
      {
        check: {
          shown: ["CPU from 8"],
          controls: [["spinbutton", "CPU from", { value: "4" }]],
          counts: [[["spinbutton", "CPU from"], 1]],
        },
      },
      { press: ["button", "Clear CPU from 8"] },
    ],
    expect: { filter: ["cpu gte 4"], focus: ["group", "Filters"] },
  },
  {
    id: "FILTERS.LINKS.1",
    title:
      "Without scripts the none-of move is a link to the query its button would write",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      url: "tab=overview&status=failed&cpu__gte=4&page=3&size=10",
      scripts: false,
      parts: FILTERS,
    },
    steps: [],
    expect: {
      controls: [
        [
          "link",
          "Match none of these instead",
          {
            href: "?tab=overview&cpu__gte=4&status__isNone=failed&page=1&size=10",
          },
        ],
      ],
    },
  },
  {
    id: "FILTERS.NOJS.1",
    title:
      "In memory without scripts the filters show what applies, and lead nowhere",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      query: "status=failed",
      scripts: false,
      parts: FILTERS,
    },
    steps: [],
    expect: {
      controls: [["checkbox", "failed", { checked: true }]],
      absent: [
        ["link", null],
        ["button", "Apply filters"],
      ],
    },
  },
  {
    id: "FILTERS.FORM.2",
    title: "Once scripts run a submission of the filters changes nothing",
    part: "Filters",
    given: {
      records: JOBS,
      manual: true,
      url: "status=failed&page=1&size=50",
      parts: FILTERS,
    },
    steps: [{ key: "Enter", on: ["textbox", "name contains"] }],
    expect: { filter: ["status isAny failed"], history: [], requests: 0 },
  },
  {
    id: "FILTERS.FORM.3",
    title: "With an address Apply filters applies what was typed, in place",
    part: "Filters",
    given: { records: JOBS, url: "status=failed&page=2", parts: FILTERS },
    steps: [
      { type: "web", on: ["textbox", "name contains"] },
      { press: ["button", "Apply filters"] },
    ],
    expect: { filter: ["name contains web", "status isAny failed"], page: 1 },
  },
];

/** The sort panel. */
export const SORT_PANEL_CASES: readonly ScenarioCase[] = [
  {
    id: "SORTPANEL.LIST.1",
    title: "Terms are listed in order, with no move past either end",
    part: "SortPanel",
    given: {
      records: MACHINES,
      query: "sort=status__asc&sort=cores__desc&sort=name__asc",
      parts: SORT_PANEL,
    },
    steps: [],
    expect: {
      controls: [
        ["button", "Remove", { description: "status, ascending" }],
        ["button", "Remove", { description: "cores, descending" }],
        ["button", "Remove", { description: "name, ascending" }],
        [
          "button",
          "Move up",
          { description: "status, ascending", disabled: true },
        ],
        [
          "button",
          "Move up",
          { description: "cores, descending", disabled: false },
        ],
        [
          "button",
          "Move down",
          { description: "cores, descending", disabled: false },
        ],
        [
          "button",
          "Move down",
          { description: "name, ascending", disabled: true },
        ],
      ],
    },
  },
  {
    id: "SORTPANEL.MOVE.1",
    title: "Moving a term says the order that results",
    part: "SortPanel",
    given: {
      records: MACHINES,
      query: "sort=status__asc&sort=cores__desc&sort=name__asc",
      parts: SORT_PANEL,
    },
    steps: [
      { press: ["button", "Move up", { description: "name, ascending" }] },
    ],
    expect: {
      sort: ["status asc", "name asc", "cores desc"],
      said: [
        "Sorted by status, ascending; then name, ascending; then cores, descending.",
      ],
    },
  },
  {
    id: "SORTPANEL.MOVE.2",
    title: "Move down puts a term after the next one",
    part: "SortPanel",
    given: {
      records: MACHINES,
      query: "sort=status__asc&sort=cores__desc",
      parts: SORT_PANEL,
    },
    steps: [
      { press: ["button", "Move down", { description: "status, ascending" }] },
    ],
    expect: { sort: ["cores desc", "status asc"] },
  },
  {
    id: "SORTPANEL.FOCUS.1",
    title:
      "A move button that becomes disabled hands focus to that term's Remove",
    part: "SortPanel",
    given: {
      records: MACHINES,
      query: "sort=status__asc&sort=cores__desc&sort=name__asc",
      parts: SORT_PANEL,
    },
    steps: [
      { focus: ["button", "Move up", { description: "cores, descending" }] },
      { press: ["button", "Move up", { description: "cores, descending" }] },
    ],
    expect: {
      sort: ["cores desc", "status asc", "name asc"],
      controls: [
        [
          "button",
          "Remove",
          { description: "cores, descending", focused: true },
        ],
      ],
    },
  },
  {
    id: "SORTPANEL.FOCUS.2",
    title:
      "Removing a term hands focus to the next Remove, and removing the last one to the panel",
    part: "SortPanel",
    given: {
      records: MACHINES,
      query: "sort=status__asc&sort=cores__desc",
      parts: SORT_PANEL,
    },
    steps: [
      { press: ["button", "Remove", { description: "status, ascending" }] },
      {
        check: {
          controls: [
            [
              "button",
              "Remove",
              { description: "cores, descending", focused: true },
            ],
          ],
        },
      },
      { press: ["button", "Remove", { description: "cores, descending" }] },
    ],
    expect: { sort: [], focus: ["region", "Sort"] },
  },
  {
    id: "SORTPANEL.EMPTY.1",
    title: "With no term the panel says what orders the rows",
    part: "SortPanel",
    given: { records: MACHINES, parts: SORT_PANEL },
    steps: [],
    expect: { shown: ["Not sorted: the source documents no order."] },
  },
  {
    id: "SORTPANEL.LINKS.1",
    title:
      "Without scripts each move and removal is a link to the order it leads to",
    part: "SortPanel",
    given: {
      records: MACHINES,
      url: "sort=status__asc&sort=cores__desc&page=3&size=25",
      scripts: false,
      parts: SORT_PANEL,
    },
    steps: [],
    expect: {
      controls: [
        [
          "link",
          "Move up",
          {
            description: "cores, descending",
            hrefHas: { sort: ["cores__desc", "status__asc"], page: ["1"] },
          },
        ],
        [
          "link",
          "Remove",
          {
            description: "status, ascending",
            hrefHas: { sort: ["cores__desc"], page: ["1"] },
          },
        ],
      ],
      absent: [["button", null]],
    },
  },
  {
    id: "SORTPANEL.LINKS.2",
    title: "In memory without scripts the panel leads nowhere",
    part: "SortPanel",
    given: {
      records: MACHINES,
      query: "sort=status__asc&sort=cores__desc",
      scripts: false,
      parts: SORT_PANEL,
    },
    steps: [],
    expect: {
      shown: ["status", "cores"],
      absent: [
        ["link", null],
        ["button", null, { disabled: false }],
      ],
    },
  },
  {
    id: "SORTPANEL.HYDRATE.1",
    title: "The focus on a link stays on the button that replaces it",
    part: "SortPanel",
    given: {
      records: MACHINES,
      url: "sort=status__asc&sort=cores__desc",
      scripts: false,
      parts: SORT_PANEL,
    },
    steps: [
      { focus: ["link", "Move up", { description: "cores, descending" }] },
      { hydrate: true },
    ],
    expect: {
      controls: [
        [
          "button",
          "Move up",
          { description: "cores, descending", focused: true },
        ],
      ],
    },
  },
];

/** The pages: what stands, and where each move leads. */
export const PAGINATION_CASES: readonly ScenarioCase[] = [
  {
    id: "PAGE.BAR.1",
    title: "The bar gives the range, the total, and only the moves that exist",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      query: "page=1&size=2",
      parts: PAGINATION,
    },
    steps: [{ answer: { rows: ["m-1", "m-2"], total: 5 } }],
    expect: {
      shown: ["Showing 1–2 out of 5 records"],
      controls: [
        [
          "combobox",
          "Page",
          { options: ["1", "2", "3"], description: "of 3 pages" },
        ],
        ["button", "First page", { disabled: true }],
        ["button", "Previous page", { disabled: true }],
        ["button", "Next page", { disabled: false }],
        ["button", "Last page", { disabled: false }],
      ],
    },
  },
  {
    id: "PAGE.BAR.2",
    title: "A lower bound is worded as one, with no last page",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      query: "page=1&size=2",
      parts: PAGINATION,
    },
    steps: [{ answer: { rows: ["m-1", "m-2"], total: { atLeast: 7 } } }],
    expect: {
      shown: ["Showing 1–2 out of at least 7 records"],
      controls: [
        ["button", "Last page", { disabled: true }],
        ["button", "Next page", { disabled: false }],
      ],
    },
  },
  {
    id: "PAGE.BAR.3",
    title: "While a new query is in flight the bar claims no total",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      query: "page=1&size=2",
      parts: PAGINATION,
    },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 5 } },
      { setSearch: "alpha" },
    ],
    expect: {
      hidden: ["out of", "Showing"],
      controls: [["button", "Next page", { disabled: true }]],
    },
  },
  {
    id: "PAGE.BAR.4",
    title:
      "When the focused button becomes unavailable, focus goes to the page select",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      query: "page=1&size=2",
      parts: PAGINATION,
    },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 4 } },
      { focus: ["button", "Next page"] },
      { press: ["button", "Next page"] },
    ],
    expect: { page: 2, focus: ["combobox", "Page"] },
  },
  {
    id: "PAGE.BAR.5",
    title: "A new page size goes back to page 1",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      query: "page=2&size=2",
      parts: PAGINATION,
    },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 6 } },
      { type: "50", on: ["combobox", "Records per page"] },
    ],
    expect: { page: 1, size: 50 },
  },
  {
    id: "PAGE.BAR.7",
    title: "Each control goes to the page it names",
    part: "Pagination",
    given: { records: FLEET, query: "page=2&size=10", parts: PAGINATION },
    steps: [
      { press: ["button", "Last page"] },
      { check: { page: 13 } },
      { press: ["button", "Previous page"] },
      { check: { page: 12 } },
      { type: "5", on: ["combobox", "Page"] },
      { check: { page: 5 } },
      { press: ["button", "First page"] },
    ],
    expect: { page: 1 },
  },
  {
    id: "PAGE.BAR.8",
    title: "On the last page the bar offers no move further",
    part: "Pagination",
    given: { records: FLEET, query: "page=13&size=10", parts: PAGINATION },
    steps: [],
    expect: {
      controls: [
        ["button", "First page", { disabled: false }],
        ["button", "Previous page", { disabled: false }],
        ["button", "Next page", { disabled: true }],
        ["button", "Last page", { disabled: true }],
      ],
    },
  },
  {
    id: "PAGE.FORMS.2",
    title: "With an address the forms' own buttons stay in place too",
    part: "Pagination",
    given: { records: FLEET, url: "page=2&size=10", parts: PAGINATION },
    steps: [
      { type: "50", on: ["combobox", "Records per page"] },
      { press: ["button", "Apply page size"] },
      { type: "3", on: ["combobox", "Page"] },
      { press: ["button", "Go to page"] },
    ],
    expect: { page: 3, size: 50 },
  },
  {
    id: "PAGE.CURSOR.1",
    title: "A cursor source moves by its tokens and offers no jump",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      query: "page=1&size=2",
      cursors: true,
      parts: PAGINATION,
    },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 6, next: "c:m1" } },
      { check: { controls: [["combobox", "Page", { options: ["1"] }]] } },
      { press: ["button", "Next page"] },
    ],
    expect: {
      page: 2,
      size: 2,
      cursor: "c:m1",
      controls: [
        ["combobox", "Page", { value: "2", options: ["1", "2"] }],
        ["button", "Last page", { disabled: true }],
        ["button", "Previous page", { disabled: false }],
      ],
    },
  },
  {
    id: "PAGE.LINKS.1",
    title: "With an address every reachable page is a link, scripts or not",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      url: "tab=overview&status=failed&page=2&size=2",
      parts: PAGINATION,
    },
    steps: [{ answer: { rows: ["m-1", "m-2"], total: 6 } }],
    expect: {
      controls: [
        [
          "link",
          "Previous page",
          { href: "?tab=overview&status=failed&page=1&size=2" },
        ],
        [
          "link",
          "Next page",
          { href: "?tab=overview&status=failed&page=3&size=2" },
        ],
      ],
      absent: [["button", "Next page"]],
    },
  },
  {
    id: "PAGE.LINKS.2",
    title: "A plain press on a page link moves in place",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      url: "tab=overview&status=failed&page=2&size=2",
      parts: PAGINATION,
    },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 6 } },
      { press: ["link", "Next page"] },
    ],
    expect: { page: 3, history: ["push"] },
  },
  {
    id: "PAGE.LINKS.3",
    title: "A press with a modifier key is left to the browser",
    part: "Pagination",
    given: { records: FLEET, url: "page=2&size=10", parts: PAGINATION },
    steps: [{ key: "Enter", on: ["link", "Next page"], modified: true }],
    expect: { page: 2, history: [] },
  },
  {
    id: "PAGE.SERVER.1",
    title: "Before any answer the server's bar claims no count",
    part: "Pagination",
    given: {
      records: MACHINES,
      manual: true,
      scripts: false,
      parts: PAGINATION,
    },
    steps: [],
    expect: { controls: [["navigation", "Pagination"]], hidden: ["out of"] },
  },
  {
    id: "PAGE.LINKS.4",
    title: "With an open view every page link carries it",
    part: "Pagination",
    given: {
      records: FLEET,
      url: "view=failed&status=failed&page=2&size=10",
      scripts: false,
      views: MACHINE_VIEWS,
      parts: PAGINATION,
    },
    steps: [],
    expect: {
      controls: [
        [
          "link",
          "Next page",
          { href: "?view=failed&status=failed&page=3&size=10" },
        ],
        [
          "link",
          "First page",
          { href: "?view=failed&status=failed&page=1&size=10" },
        ],
      ],
    },
  },
];

/** The saved views and their dialogs. */
export const SAVED_VIEW_CASES: readonly ScenarioCase[] = [
  {
    id: "VIEWS.PANEL.1",
    title: "The select lists the views; with none open only Save as is offered",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [],
    expect: {
      controls: [
        [
          "combobox",
          "View",
          {
            value: "No saved view",
            options: ["No saved view", "Failed", "Running"],
          },
        ],
        ["button", "Save", { disabled: true }],
        ["button", "Rename…", { disabled: true }],
        ["button", "Delete…", { disabled: true }],
        ["button", "Save as…", { disabled: false }],
      ],
    },
  },
  {
    id: "VIEWS.PANEL.2",
    title:
      "Opening is said by the panel's own status, not by the root's announcer",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [{ type: "Failed", on: ["combobox", "View"] }],
    expect: {
      filter: ["status isAny failed"],
      controls: [["status", null, { text: 'Opened "Failed".' }]],
      said: [],
    },
  },
  {
    id: "VIEWS.PANEL.3",
    title:
      "A changed view is described as modified; saving it moves focus to the select",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      {
        setPredicate: {
          field: "status",
          operator: "isAny",
          operands: ["running"],
        },
      },
      {
        check: {
          controls: [["combobox", "View", { description: "Modified" }]],
        },
      },
      { press: ["button", "Save"] },
    ],
    expect: {
      controls: [
        ["status", null, { text: 'Saved "Failed".' }],
        ["button", "Save", { disabled: true }],
      ],
      focus: ["combobox", "View"],
    },
  },
  {
    id: "VIEWS.PANEL.4",
    title: "Deleting asks first with focus on Cancel, and keeps the query",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { press: ["button", "Delete…"] },
      {
        check: {
          controls: [
            [
              "dialog",
              'Delete "Failed"? This cannot be undone.',
              { open: true },
            ],
          ],
        },
      },
      { check: { focus: ["button", "Cancel"] } },
      { press: ["button", "Delete view"] },
    ],
    expect: {
      filter: ["status isAny failed"],
      focus: ["combobox", "View"],
      controls: [
        ["status", null, { text: "View deleted." }],
        ["combobox", "View", { options: ["No saved view", "Running"] }],
      ],
      absent: [["dialog", null]],
    },
  },
  {
    id: "VIEWS.PANEL.5",
    title:
      "A name conflict is described on the input and the dialog stays open",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { press: ["button", "Rename…"] },
      { type: "Running", on: ["textbox", "Name"] },
      { key: "Enter", on: ["textbox", "Name"] },
    ],
    expect: {
      controls: [
        ["dialog", null, { open: true }],
        [
          "textbox",
          "Name",
          { description: 'A view named "Running" already exists.' },
        ],
      ],
    },
  },
  {
    id: "VIEWS.NOJS.1",
    title: "Without scripts only a notice stands in the panel's place",
    part: "SavedViews",
    given: {
      records: MACHINES,
      scripts: false,
      views: MACHINE_VIEWS,
      parts: SAVED_VIEWS,
    },
    steps: [],
    expect: {
      shown: ["Saved views need JavaScript. A link to a query still works."],
      absent: [
        ["combobox", "View"],
        ["button", null],
      ],
    },
  },
  {
    id: "VIEWS.CONFLICT.1",
    title:
      "A save over a view changed elsewhere says so and offers to overwrite it",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { changeView: "failed", query: "status=running" },
      {
        setPredicate: {
          field: "status",
          operator: "isAny",
          operands: ["failed", "running"],
        },
      },
      { press: ["button", "Save"] },
      {
        check: {
          controls: [
            [
              "status",
              null,
              {
                text: 'Not saved: "Failed" was changed elsewhere. Overwrite it, save your changes as a new view, or discard them.',
              },
            ],
            ["button", "Overwrite"],
            ["button", "Discard changes"],
          ],
        },
      },
      { press: ["button", "Overwrite"] },
    ],
    expect: {
      controls: [
        ["status", null, { text: 'Saved "Failed".' }],
        ["button", "Save", { disabled: true }],
      ],
    },
  },
  {
    id: "VIEWS.CONFLICT.2",
    title: "Discarding the changes takes the stored view's query",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { changeView: "failed", query: "status=running" },
      {
        setPredicate: {
          field: "status",
          operator: "isAny",
          operands: ["failed", "running"],
        },
      },
      { press: ["button", "Save"] },
      { press: ["button", "Discard changes"] },
    ],
    expect: {
      filter: ["status isAny running"],
      hidden: ["Modified"],
      controls: [
        ["button", "Save", { disabled: true }],
        ["button", "Revert", { disabled: true }],
      ],
    },
  },
  {
    id: "VIEWS.STORE.1",
    title:
      "A store that cannot be read disables the panel, says why and offers to try again",
    part: "SavedViews",
    given: {
      records: MACHINES,
      unreadableViews: "view storage is unavailable: blocked",
      parts: SAVED_VIEWS,
    },
    steps: [],
    expect: {
      shown: [
        "Saved views are unavailable: view storage is unavailable: blocked.",
      ],
      controls: [
        ["combobox", "View", { disabled: true }],
        ["button", "Save as…", { disabled: true }],
        ["button", "Try again", { disabled: false }],
      ],
    },
  },
  {
    id: "VIEWS.STORE.2",
    title:
      "Try again lists the views once they can be read, and focus moves to the select",
    part: "SavedViews",
    given: {
      records: MACHINES,
      views: MACHINE_VIEWS,
      unreadableViews: "blocked",
      parts: SAVED_VIEWS,
    },
    steps: [{ allowViews: true }, { press: ["button", "Try again"] }],
    expect: {
      controls: [
        [
          "combobox",
          "View",
          { disabled: false, options: ["No saved view", "Failed", "Running"] },
        ],
      ],
      hidden: ["Saved views are unavailable"],
      absent: [["button", "Try again"]],
      focus: ["combobox", "View"],
    },
  },
  {
    id: "VIEWS.PANEL.6",
    title: "Escape closes a dialog and returns focus to its command",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { press: ["button", "Rename…"] },
      { key: "Escape" },
    ],
    expect: { focus: ["button", "Rename…"], absent: [["dialog", null]] },
  },
  {
    id: "VIEWS.PANEL.7",
    title: "Save as keeps the query under a new name and opens it",
    part: "SavedViews",
    given: {
      records: MACHINES,
      views: MACHINE_VIEWS,
      query: "status=failed&sort=name__asc",
      parts: SAVED_VIEWS,
    },
    steps: [
      { press: ["button", "Save as…"] },
      { type: "Failed by name", on: ["textbox", "Name"] },
      { press: ["button", "Save view"] },
    ],
    expect: {
      absent: [["dialog", null]],
      controls: [
        [
          "combobox",
          "View",
          {
            value: "Failed by name",
            options: ["Failed", "Failed by name", "Running"],
          },
        ],
      ],
    },
  },
  {
    id: "VIEWS.PANEL.8",
    title:
      "Rename gives the open view a free name, and Cancel keeps the old one",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { press: ["button", "Rename…"] },
      { type: "Dropped", on: ["textbox", "Name"] },
      { press: ["button", "Cancel"] },
      { check: { controls: [["combobox", "View", { value: "Failed" }]] } },
      { press: ["button", "Rename…"] },
      { type: "Broken", on: ["textbox", "Name"] },
      { press: ["button", "Rename"] },
    ],
    expect: {
      absent: [["dialog", null]],
      filter: ["status isAny failed"],
      controls: [["combobox", "View", { value: "Broken" }]],
    },
  },
  {
    id: "VIEWS.PANEL.9",
    title: "Revert goes back to the query of the open view",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      {
        setPredicate: {
          field: "status",
          operator: "isAny",
          operands: ["running"],
        },
      },
      { press: ["button", "Revert"] },
    ],
    expect: { filter: ["status isAny failed"], hidden: ["Modified"] },
  },
  {
    id: "VIEWS.PANEL.10",
    title:
      "Editing a refused name takes the refusal back, and submitting it again tells it again",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { press: ["button", "Save as…"] },
      { type: "Failed", on: ["textbox", "Name"] },
      { press: ["button", "Save view"] },
      {
        check: {
          controls: [
            [
              "textbox",
              "Name",
              { description: 'A view named "Failed" already exists.' },
            ],
          ],
          focus: ["textbox", "Name"],
        },
      },
      { press: ["button", "Save view"] },
      {
        check: {
          controls: [
            [
              "textbox",
              "Name",
              { description: 'A view named "Failed" already exists.' },
            ],
          ],
          focus: ["textbox", "Name"],
        },
      },
      { type: "Failed too", on: ["textbox", "Name"] },
    ],
    expect: {
      controls: [["textbox", "Name", { description: null, invalid: null }]],
    },
  },
  {
    id: "VIEWS.PANEL.11",
    title: "A dialog about a view closes as another view is opened",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { press: ["button", "Rename…"] },
      { type: "Dropped", on: ["textbox", "Name"] },
      { openView: "running" },
      { check: { absent: [["dialog", null]] } },
      { press: ["button", "Rename…"] },
    ],
    expect: { controls: [["textbox", "Name", { value: "Running" }]] },
  },
  {
    id: "VIEWS.PANEL.12",
    title:
      "A deletion that fails closes its dialog, says why and returns focus to its command",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { changeView: "failed", query: "status=running" },
      { press: ["button", "Delete…"] },
      { press: ["button", "Delete view"] },
    ],
    expect: {
      absent: [["dialog", null]],
      focus: ["button", "Delete…"],
      controls: [
        ["combobox", "View", { value: "Failed" }],
        [
          "status",
          null,
          {
            text: 'Not deleted: "Failed" was changed elsewhere. Its latest version is open; try again.',
          },
        ],
      ],
    },
  },
  {
    id: "VIEWS.PANEL.13",
    title:
      "Escape is told of every dialog: a name typed is gone, and focus lost later still returns",
    part: "SavedViews",
    given: { records: MACHINES, views: MACHINE_VIEWS, parts: SAVED_VIEWS },
    steps: [
      { type: "Failed", on: ["combobox", "View"] },
      { press: ["button", "Rename…"] },
      { type: "Dropped", on: ["textbox", "Name"] },
      { key: "Escape" },
      { press: ["button", "Rename…"] },
      { check: { controls: [["textbox", "Name", { value: "Failed" }]] } },
      { key: "Escape" },
      ...["Rename…", "Save as…", "Delete…"].flatMap(
        (command): readonly CaseStep[] => [
          { press: ["button", command] },
          { key: "Escape" },
          {
            setPredicate: {
              field: "status",
              operator: "isAny",
              operands: ["running"],
            },
          },
          { press: ["button", "Revert"] },
          { check: { focus: ["combobox", "View"] } },
        ],
      ),
    ],
    expect: { filter: ["status isAny failed"], absent: [["dialog", null]] },
  },
  {
    id: "VIEWS.OFFER.1",
    title: "Over a provider given no views, the part refuses to mount",
    part: "SavedViews",
    given: { records: MACHINES, parts: SAVED_VIEWS },
    steps: [],
    expect: { mountFails: "requires the views port" },
  },
];
