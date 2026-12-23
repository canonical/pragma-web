/** The table's cases: its columns, its selection, its records and what it says. */

import {
  EXAMPLE_MACHINES,
  EXAMPLE_TABLE,
  FILTERS,
  FLEET,
  JOBS,
  MACHINE_TABLE,
  MACHINES,
  PAGED_TABLE,
  PAGINATION,
  SELECTABLE_TABLE,
  SETTINGS_TABLE,
  SHAPES,
  WORKLOAD_TABLE,
  WORKLOADS,
} from "./fixtures.js";
import type { ScenarioCase } from "./types.js";

/** The table: its states, its headers, its column menus and its rows. */
export const TABLE_CASES: readonly ScenarioCase[] = [
  {
    id: "TABLE.STATUS.1",
    title:
      "While loading, the table is busy and says so in a row, not through the announcer",
    part: "Table",
    given: { records: MACHINES, manual: true, parts: MACHINE_TABLE },
    steps: [],
    expect: {
      controls: [
        ["table", "Machines", { busy: true }],
        ["row", null, { textIncludes: "Loading…" }],
      ],
      said: [],
    },
  },
  {
    id: "TABLE.STATUS.2",
    title: "A first failure is written in the table with its reason",
    part: "Table",
    given: { records: MACHINES, manual: true, parts: MACHINE_TABLE },
    steps: [{ answer: { failed: "the inventory is unreachable" } }],
    expect: {
      controls: [
        [
          "row",
          null,
          {
            textIncludes:
              "These records could not be loaded: the inventory is unreachable.",
          },
        ],
      ],
    },
  },
  {
    id: "TABLE.STATUS.3",
    title: "An empty collection and an empty match read differently",
    part: "Table",
    given: { records: MACHINES, manual: true, parts: MACHINE_TABLE },
    steps: [
      { answer: { rows: [], total: 0 } },
      { check: { shown: ["There is nothing here yet."] } },
      { setSearch: "zz" },
      { answer: { rows: [], total: 0 } },
    ],
    expect: {
      shown: ["No records match this query."],
      hidden: ["There is nothing here yet."],
    },
  },
  {
    id: "TABLE.STATUS.4",
    title:
      "A failed sort keeps the rows, the focus and the header's state, and says why above them",
    part: "Table",
    given: { records: MACHINES, manual: true, parts: MACHINE_TABLE },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 2 } },
      { focus: ["button", "Name"] },
      { press: ["button", "Name"] },
      { answer: { failed: "the inventory is unreachable" } },
    ],
    expect: {
      rows: 2,
      shown: [
        "These records do not match the current query: the inventory is unreachable.",
      ],
      focus: ["button", "Name"],
      controls: [["columnheader", "Name", { sort: "ascending" }]],
    },
  },
  {
    id: "TABLE.SORT.5",
    title: "The header states its order on the cell and on its button",
    part: "Table",
    given: { records: MACHINES, parts: MACHINE_TABLE },
    steps: [{ press: ["button", "Name"] }],
    expect: {
      sort: ["name asc"],
      controls: [
        ["columnheader", "Name", { sort: "ascending" }],
        ["button", "Name", { description: "ascending" }],
        ["columnheader", "Status", { sort: null }],
      ],
    },
  },
  {
    id: "TABLE.SORT.6",
    title:
      "With several terms only the first header claims the sort; each button gives its place",
    part: "Table",
    given: { records: MACHINES, parts: MACHINE_TABLE },
    steps: [
      { press: ["button", "Name"] },
      { key: "Enter", on: ["button", "Status"], shift: true },
    ],
    expect: {
      sort: ["name asc", "status asc"],
      focus: ["button", "Status"],
      controls: [
        ["columnheader", "Name", { sort: "ascending" }],
        ["columnheader", "Status", { sort: null }],
        ["button", "Name", { description: "ascending, 1st of 2" }],
        ["button", "Status", { description: "ascending, 2nd of 2" }],
      ],
    },
  },
  {
    id: "TABLE.SORT.7",
    title: "Shift with Enter or Space adds a term",
    part: "Table",
    given: { records: MACHINES, parts: MACHINE_TABLE },
    steps: [
      { key: "Enter", on: ["button", "Name"] },
      { key: "Enter", on: ["button", "Status"], shift: true },
      { key: " ", on: ["button", "Cores"], shift: true },
    ],
    expect: {
      sort: ["name asc", "status asc", "cores asc"],
      focus: ["button", "Cores"],
    },
  },
  {
    id: "TABLE.SORT.8",
    title:
      "A term past the source's limit changes nothing, and is shown and said",
    part: "Table",
    given: { records: MACHINES, sortTerms: 2, parts: MACHINE_TABLE },
    steps: [
      { press: ["button", "Name"] },
      { key: "Enter", on: ["button", "Status"], shift: true },
      { key: "Enter", on: ["button", "Cores"], shift: true },
    ],
    expect: {
      sort: ["name asc", "status asc"],
      shown: ["Sort unchanged: this source orders by at most 2 terms."],
      said: [
        "Sorted by name, ascending.",
        "Sorted by name, ascending; then status, ascending.",
        "Sort unchanged: this source orders by at most 2 terms.",
      ],
    },
  },
  {
    id: "TABLE.SORT.9",
    title: "The refusal's reason goes when focus leaves that header",
    part: "Table",
    given: { records: MACHINES, sortTerms: 1, parts: MACHINE_TABLE },
    steps: [
      { press: ["button", "Name"] },
      { key: "Enter", on: ["button", "Status"], shift: true },
      {
        check: {
          shown: ["Sort unchanged: this source orders by at most 1 term."],
        },
      },
      { focus: ["button", "Name"] },
    ],
    expect: { hidden: ["Sort unchanged"] },
  },
  {
    id: "TABLE.SORT.10",
    title:
      "Sorting keeps focus on the same button; arrow keys do nothing, as this is no grid",
    part: "Table",
    given: { records: MACHINES, parts: MACHINE_TABLE },
    steps: [
      { focus: ["button", "Status"] },
      { press: ["button", "Status"] },
      { key: "ArrowRight" },
      { key: "ArrowDown" },
    ],
    expect: {
      sort: ["status asc"],
      focus: ["button", "Status"],
      absent: [["grid", null]],
    },
  },
  {
    id: "TABLE.SORT.11",
    title:
      "The source's default order shows in the header; the first press states it",
    part: "Table",
    given: {
      records: MACHINES,
      defaultSort: [{ field: "name", direction: "asc" }],
      parts: MACHINE_TABLE,
    },
    steps: [
      {
        check: { controls: [["columnheader", "Name", { sort: "ascending" }]] },
      },
      { press: ["button", "Name"] },
    ],
    expect: { sort: ["name asc"] },
  },
  {
    id: "TABLE.SORT.12",
    title:
      "A hidden column still orders the rows, and while the first term's column is hidden no header claims the sort",
    part: "Table",
    given: {
      records: MACHINES,
      query: "sort=status__desc&sort=cores__asc",
      preferences: { "table.t.hidden": ["status"] },
      parts: MACHINE_TABLE,
    },
    steps: [],
    expect: {
      sort: ["status desc", "cores asc"],
      columns: { Machines: ["Name", "Cores"] },
      controls: [
        ["columnheader", "Name", { sort: null }],
        ["columnheader", "Cores", { sort: null }],
      ],
    },
  },
  {
    id: "TABLE.MENU.1",
    title: "A header menu sorts, and focus returns to the menu's button",
    part: "Table",
    given: { records: MACHINES, parts: MACHINE_TABLE },
    steps: [
      { press: ["button", "Column options for Status"] },
      { press: ["menuitem", "Sort descending"] },
    ],
    expect: {
      sort: ["status desc"],
      focus: ["button", "Column options for Status"],
    },
  },
  {
    id: "TABLE.MENU.2",
    title:
      "The menu adds a term while the source has room, and sorts alone when it has none",
    part: "Table",
    given: { records: MACHINES, sortTerms: 2, parts: MACHINE_TABLE },
    steps: [
      { press: ["button", "Name"] },
      { press: ["button", "Column options for Status"] },
      { press: ["menuitem", "Sort ascending"] },
      { check: { sort: ["name asc", "status asc"] } },
      { press: ["button", "Column options for Cores"] },
      { press: ["menuitem", "Sort descending"] },
    ],
    expect: { sort: ["cores desc"] },
  },
  {
    id: "TABLE.MENU.3",
    title:
      "Hiding a column says so, asks nothing and moves focus to the heading now in its place",
    part: "Table",
    given: { records: MACHINES, parts: MACHINE_TABLE },
    steps: [
      { press: ["button", "Column options for Status"] },
      { press: ["menuitem", "Hide column"] },
    ],
    expect: {
      columns: { Machines: ["Name", "Cores"] },
      said: ["Status hidden"],
      focus: ["button", "Cores"],
      requests: 0,
      history: [],
    },
  },
  {
    id: "TABLE.MENU.4",
    title:
      "Moving a column says its new place and keeps focus on its menu button",
    part: "Table",
    given: { records: MACHINES, parts: MACHINE_TABLE },
    steps: [
      { press: ["button", "Column options for Name"] },
      { press: ["menuitem", "Move column right"] },
    ],
    expect: {
      columns: { Machines: ["Status", "Name", "Cores"] },
      said: ["Name moved to position 2 of 3"],
      focus: ["button", "Column options for Name"],
      requests: 0,
    },
  },
  {
    id: "TABLE.MENU.8",
    title: "The menu removes a sort, and moves a column left",
    part: "Table",
    given: {
      records: MACHINES,
      query: "sort=status__asc",
      parts: MACHINE_TABLE,
    },
    steps: [
      { press: ["button", "Column options for Status"] },
      { press: ["menuitem", "Remove from sort"] },
      { check: { sort: [] } },
      { press: ["button", "Column options for Status"] },
      { press: ["menuitem", "Move column left"] },
    ],
    expect: { columns: { Machines: ["Status", "Name", "Cores"] } },
  },
  {
    id: "TABLE.SELECT.1",
    title:
      "Each row has a checkbox named by its record, and the row states its selection",
    part: "Table",
    given: {
      records: MACHINES,
      parts: SELECTABLE_TABLE,
    },
    steps: [{ press: ["checkbox", "Select alpha"] }],
    expect: {
      selection: ["m-1"],
      controls: [
        ["checkbox", "Select alpha", { checked: true }],
        ["row", "alpha", { selected: true }],
        ["row", "beta", { selected: false }],
        ["checkbox", "Select beta", { checked: false }],
        ["checkbox", "Select all displayed records", { checked: "mixed" }],
      ],
    },
  },
  {
    id: "TABLE.SELECT.2",
    title:
      "Select all takes the displayed records and keeps rows selected elsewhere",
    part: "Table",
    given: {
      records: MACHINES,
      selection: ["elsewhere"],
      parts: SELECTABLE_TABLE,
    },
    steps: [{ press: ["checkbox", "Select all displayed records"] }],
    expect: { selection: ["elsewhere", "m-1", "m-2"] },
  },
  {
    id: "TABLE.SELECT.4",
    title: "Select all, pressed once more, clears the page's records",
    part: "Table",
    given: { records: MACHINES, selection: ["m-9"], parts: SELECTABLE_TABLE },
    steps: [
      { press: ["checkbox", "Select all displayed records"] },
      { check: { selection: ["m-9", "m-1", "m-2"] } },
      { press: ["checkbox", "Select all displayed records"] },
    ],
    expect: { selection: ["m-9"] },
  },
  {
    id: "TABLE.SELECT.3",
    title: "Select all over no rows is not checked",
    part: "Table",
    given: {
      records: MACHINES,
      manual: true,
      parts: SELECTABLE_TABLE,
    },
    steps: [{ answer: { rows: [], total: 0 } }],
    expect: {
      controls: [
        ["checkbox", "Select all displayed records", { checked: false }],
      ],
    },
  },
  {
    id: "TABLE.SIZE.6",
    title:
      "The edge is a separator with bounds, and an arrow key moves it 16 px",
    part: "Table",
    given: {
      records: MACHINES,
      width: 400,
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Machines",
          columns: [
            {
              id: "name",
              field: "name",
              header: "Name",
              sizing: { kind: "flex", weight: 1, minPx: 50, maxPx: 100 },
              resizable: true,
            },
            {
              id: "status",
              field: "status",
              sizing: { kind: "flex", weight: 1, minPx: 100 },
            },
          ],
        },
      ],
    },
    steps: [
      {
        check: {
          controls: [
            [
              "separator",
              "Name",
              { valueMin: 50, valueMax: 100, valueText: "100 pixels" },
            ],
          ],
        },
      },
      { key: "ArrowLeft", on: ["separator", "Name"] },
    ],
    expect: { controls: [["separator", "Name", { valueText: "84 pixels" }]] },
  },
  {
    id: "TABLE.SIZE.7",
    title: "Where text runs right to left the arrows move the edge its way",
    part: "Table",
    given: {
      records: MACHINES,
      width: 400,
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Machines",
          columns: [
            {
              id: "name",
              field: "name",
              header: "Name",
              sizing: { kind: "flex", weight: 1, minPx: 50, maxPx: 100 },
              resizable: true,
            },
            {
              id: "status",
              field: "status",
              sizing: { kind: "flex", weight: 1, minPx: 100 },
            },
          ],
        },
      ],
    },
    steps: [{ key: "ArrowRight", on: ["separator", "Name"], direction: "rtl" }],
    expect: { controls: [["separator", "Name", { valueText: "84 pixels" }]] },
  },
  {
    id: "TABLE.FOCUS.1",
    title:
      "The table is itself a tab stop only while nothing inside takes focus",
    part: "Table",
    given: {
      records: MACHINES,
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Machines",
          columns: [{ id: "name", field: "name", hideable: false }],
        },
        {
          part: "Table",
          id: "u",
          label: "Elsewhere",
          columns: [
            { id: "name", field: "name", header: "Name", sortable: true },
          ],
        },
      ],
    },
    steps: [],
    expect: {
      controls: [
        ["table", "Machines", { tabStop: true }],
        ["table", "Elsewhere", { tabStop: false }],
      ],
    },
  },
  {
    id: "TABLE.LINKS.1",
    title:
      "Without scripts a sortable header links to its next order, from page 1, every other parameter kept",
    part: "Table",
    given: {
      records: MACHINES,
      manual: true,
      url: "tab=inventory&status=failed&q=al&sort=name__asc&page=3&size=25",
      scripts: false,
      parts: MACHINE_TABLE,
    },
    steps: [],
    expect: {
      controls: [
        [
          "link",
          "Name",
          {
            href: "?tab=inventory&status=failed&q=al&sort=name__desc&page=1&size=25",
          },
        ],
        [
          "link",
          "Status",
          {
            href: "?tab=inventory&status=failed&q=al&sort=status__asc&page=1&size=25",
          },
        ],
      ],
      absent: [["button", null]],
    },
  },
  {
    id: "TABLE.LINKS.2",
    title:
      "Without scripts and without an address a sortable header is its plain label",
    part: "Table",
    given: { records: MACHINES, scripts: false, parts: MACHINE_TABLE },
    steps: [],
    expect: {
      absent: [
        ["link", null],
        ["button", null],
      ],
      controls: [["columnheader", "Name"]],
    },
  },
  {
    id: "TABLE.LINKS.3",
    title:
      "Once scripts run the sort link is a button, and keeps the focus the link had",
    part: "Table",
    given: {
      records: MACHINES,
      url: "tab=inventory",
      scripts: false,
      focus: ["link", "Name"],
      parts: MACHINE_TABLE,
    },
    steps: [{ hydrate: true }],
    expect: {
      controls: [["button", "Name"]],
      absent: [["link", "Name"]],
      focus: ["button", "Name"],
    },
  },
  {
    id: "TABLE.LINKS.4",
    title: "Checkboxes are drawn disabled until scripts run",
    part: "Table",
    given: {
      records: MACHINES,
      scripts: false,
      parts: SELECTABLE_TABLE,
    },
    steps: [],
    expect: {
      controls: [
        ["checkbox", "Select alpha", { disabled: true }],
        ["checkbox", "Select all displayed records", { disabled: true }],
        ["row", "alpha", { selected: null }],
        ["row", "beta", { selected: null }],
      ],
    },
  },
  {
    id: "TABLE.STATUS.5",
    title:
      "A failed refresh keeps the rows, idle, and says it could not refresh them",
    part: "Table",
    given: { records: MACHINES, manual: true, parts: MACHINE_TABLE },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 2 } },
      { refresh: true },
      { check: { controls: [["table", "Machines", { busy: true }]] } },
      { answer: { failed: "the inventory is unreachable" } },
    ],
    expect: {
      rows: 2,
      shown: [
        "These records could not be refreshed: the inventory is unreachable.",
      ],
      controls: [["table", "Machines", { busy: false }]],
    },
  },
  {
    id: "TABLE.STATUS.6",
    title: "A later failure replaces the earlier reason",
    part: "Table",
    given: { records: MACHINES, manual: true, parts: MACHINE_TABLE },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 2 } },
      { setSearch: "beta" },
      { answer: { failed: "offline" } },
      { setSearch: "gamma" },
      { answer: { failed: "timed out" } },
    ],
    expect: {
      controls: [
        [
          "status",
          null,
          { text: "These records do not match the current query: timed out." },
        ],
      ],
    },
  },
  {
    id: "TABLE.STATUS.7",
    title: "No access draws no row, says so once and offers no further page",
    part: "Table",
    given: {
      records: MACHINES,
      manual: true,
      query: "page=1&size=2",
      parts: PAGED_TABLE,
    },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 4 } },
      { refresh: true },
      { answer: { forbidden: true } },
    ],
    expect: {
      rows: 0,
      shown: ["You do not have permission to see these records."],
      counts: [
        [["status", null, { textIncludes: "You do not have permission" }], 1],
      ],
      controls: [["button", "Next page", { disabled: true }]],
    },
  },
  {
    id: "TABLE.SORT.13",
    title:
      "A column that offers no sort still shows its place in the order, on the header itself",
    part: "Table",
    given: {
      records: MACHINES,
      query: "sort=status__desc&sort=name__asc",
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Machines",
          columns: [
            { id: "name", field: "name", header: "Name", sortable: true },
            { id: "status", field: "status", header: "Status" },
          ],
        },
      ],
    },
    steps: [],
    expect: {
      controls: [
        [
          "columnheader",
          "Status",
          { sort: "descending", description: "descending, 1st of 2" },
        ],
      ],
      absent: [["button", "Status"]],
    },
  },
  {
    id: "TABLE.MENU.5",
    title: "Hide is unavailable on the last shown column",
    part: "Table",
    given: {
      records: MACHINES,
      preferences: { "table.t.hidden": ["status"] },
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Machines",
          columns: [
            { id: "name", field: "name", header: "Name", sortable: true },
            { id: "status", field: "status", header: "Status" },
          ],
        },
      ],
    },
    steps: [{ press: ["button", "Column options for Name"] }],
    expect: { controls: [["menuitem", "Hide column", { disabled: true }]] },
  },
  {
    id: "TABLE.MENU.6",
    title:
      "A column that can be neither sorted, hidden nor moved has no header menu",
    part: "Table",
    given: {
      records: MACHINES,
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Machines",
          columns: [{ id: "name", field: "name", hideable: false }],
        },
      ],
    },
    steps: [],
    expect: { absent: [["button", "Column options for Name"]] },
  },
  {
    id: "TABLE.MENU.7",
    title: "Escape closes a header menu and returns focus to its button",
    part: "Table",
    given: { records: MACHINES, parts: MACHINE_TABLE },
    steps: [
      { key: "Enter", on: ["button", "Column options for Status"] },
      { check: { controls: [["menuitem", "Hide column"]] } },
      { key: "Escape" },
    ],
    expect: {
      focus: ["button", "Column options for Status"],
      absent: [
        ["menu", null],
        ["menuitem", null],
      ],
    },
  },
  {
    id: "TABLE.CELL.2",
    title:
      "A cell shows its field's value as text; a value that is no text shows nothing",
    part: "Table",
    given: {
      records: SHAPES,
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Shapes",
          columns: [
            { id: "name", field: "name", rowHeader: true },
            { id: "ready", field: "ready" },
            { id: "shape", field: "shape" },
            { id: "missing", field: "missing" },
          ],
        },
      ],
    },
    steps: [],
    expect: {
      rows: 1,
      counts: [
        [["cell", "false"], 1],
        [["cell", "", { text: "" }], 2],
        [["cell", null], 3],
      ],
    },
  },
  {
    id: "TABLE.VIEWS.1",
    title:
      "Opening a view rearranges each table by its own id and asks for nothing",
    part: "Table",
    given: {
      records: MACHINES,
      views: [
        {
          id: "wide",
          name: "Wide",
          query: "",
          presentation: {
            "table.t.width.name": 240,
            "table.t.order": ["status", "name"],
            "table.u.hidden": ["status"],
          },
        },
      ],
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Machines",
          columns: [
            { id: "name", field: "name", header: "Name" },
            { id: "status", field: "status", header: "Status" },
          ],
        },
        {
          part: "Table",
          id: "u",
          label: "Elsewhere",
          columns: [
            { id: "name", field: "name", header: "Name" },
            { id: "status", field: "status", header: "Status" },
          ],
        },
      ],
    },
    steps: [{ openView: "wide" }],
    expect: {
      requests: 0,
      columns: { Machines: ["Status", "Name"], Elsewhere: ["Name"] },
    },
  },
];

/** The table's settings menu. */
export const SETTINGS_CASES: readonly ScenarioCase[] = [
  {
    id: "SETTINGS.HIDE.1",
    title: "Hiding a column says so, stores it, and asks and writes nothing",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      url: "page=1&size=50",
      parts: SETTINGS_TABLE,
    },
    steps: [
      { press: ["button", "Table settings"] },
      { press: ["menuitem", "Hide Status"] },
    ],
    expect: {
      columns: { Machines: ["Name", "Cores"] },
      preferences: { "table.t.hidden": ["status"] },
      said: ["Status hidden"],
      focus: ["button", "Table settings"],
      requests: 0,
      history: [],
    },
  },
  {
    id: "SETTINGS.HIDE.2",
    title: "Showing and moving a column say where it now stands",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      preferences: { "table.t.hidden": ["status"] },
      parts: SETTINGS_TABLE,
    },
    steps: [
      { press: ["button", "Table settings"] },
      { press: ["menuitem", "Show Status"] },
      { press: ["button", "Table settings"] },
      { press: ["menuitem", "Move Cores left"] },
    ],
    expect: {
      columns: { Machines: ["Name", "Cores", "Status"] },
      said: ["Status shown, position 2 of 3", "Cores moved to position 2 of 3"],
      focus: ["button", "Table settings"],
    },
  },
  {
    id: "SETTINGS.HIDE.4",
    title: "Each column moves right from the menu too",
    part: "SettingsMenu",
    given: { records: MACHINES, parts: SETTINGS_TABLE },
    steps: [
      { press: ["button", "Table settings"] },
      { press: ["menuitem", "Move Name right"] },
    ],
    expect: { columns: { Machines: ["Status", "Name", "Cores"] } },
  },
  {
    id: "SETTINGS.HIDE.3",
    title: "A column that must show says so when chosen",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      parts: SETTINGS_TABLE,
    },
    steps: [
      { press: ["button", "Table settings"] },
      { press: ["menuitem", "Name is always shown"] },
    ],
    expect: {
      columns: { Machines: ["Name", "Status", "Cores"] },
      said: ["Name is always shown"],
    },
  },
  {
    id: "SETTINGS.RESET.1",
    title: "Reset is disabled with nothing to clear",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      parts: SETTINGS_TABLE,
    },
    steps: [{ press: ["button", "Table settings"] }],
    expect: {
      controls: [["menuitem", "Reset table settings", { disabled: true }]],
    },
  },
  {
    id: "SETTINGS.RESET.2",
    title: "Reset clears widths, order and hidden columns, and says so",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      preferences: {
        "table.t.order": ["cores"],
        "table.t.hidden": ["status"],
        "table.t.width.name": 200,
      },
      parts: SETTINGS_TABLE,
    },
    steps: [
      { press: ["button", "Table settings"] },
      { press: ["menuitem", "Reset table settings"] },
    ],
    expect: {
      preferences: {},
      columns: { Machines: ["Name", "Status", "Cores"] },
      said: ["Table settings reset"],
      focus: ["button", "Table settings"],
    },
  },
  {
    id: "SETTINGS.VIEW.1",
    title: "Columns hidden by an open saved view offer no reset",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      views: [
        {
          id: "narrow",
          name: "Without status",
          query: "",
          presentation: { "table.t.hidden": ["status"] },
        },
      ],
      parts: SETTINGS_TABLE,
    },
    steps: [{ openView: "narrow" }, { press: ["button", "Table settings"] }],
    expect: {
      columns: { Machines: ["Name", "Cores"] },
      controls: [["menuitem", "Reset table settings", { disabled: true }]],
    },
  },
  {
    id: "SETTINGS.LINKS.1",
    title:
      "Without scripts the menu's items are links to the arrangement each names, the query kept",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      url: "status=failed&page=1&size=50",
      scripts: false,
      parts: SETTINGS_TABLE,
    },
    steps: [{ press: ["button", "Table settings"] }],
    expect: {
      controls: [
        [
          "link",
          "Hide Status",
          { hrefHas: { status: ["failed"], "table.t.hidden": ["status"] } },
        ],
      ],
    },
  },
  {
    id: "SETTINGS.LINKS.2",
    title:
      "Without scripts and without an address the button is disabled and leads nowhere",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      scripts: false,
      parts: SETTINGS_TABLE,
    },
    steps: [],
    expect: {
      controls: [["button", "Table settings", { disabled: true }]],
      absent: [["link", null]],
    },
  },
  {
    id: "SETTINGS.HYDRATE.1",
    title: "An open menu keeps its focus as scripts take over",
    part: "SettingsMenu",
    given: {
      records: MACHINES,
      url: "page=1&size=50",
      scripts: false,
      parts: SETTINGS_TABLE,
    },
    steps: [
      { press: ["button", "Table settings"] },
      { focus: ["link", "Hide Status"] },
      { hydrate: true },
    ],
    expect: { focus: ["menuitem", "Hide Status"] },
  },
];

/** The action bar over a selection. */
export const SELECTION_CASES: readonly ScenarioCase[] = [
  {
    id: "ACTION.BAR.1",
    title: "The bar shows only over a selection, and counts all of it",
    part: "ActionBar",
    given: {
      records: MACHINES,
      parts: [...SELECTABLE_TABLE, { part: "ActionBar", actions: ["Archive"] }],
    },
    steps: [
      { check: { absent: [["button", "Archive"]] } },
      { select: ["m-1", "m-9"] },
    ],
    expect: {
      controls: [
        ["status", null, { text: "2 records selected" }],
        ["button", "Deselect 2 records"],
        ["button", "Archive"],
      ],
    },
  },
  {
    id: "ACTION.BAR.2",
    title:
      "Deselecting removes the bar and returns focus to where it came from",
    part: "ActionBar",
    given: {
      records: MACHINES,
      parts: [...SELECTABLE_TABLE, { part: "ActionBar", actions: ["Archive"] }],
    },
    steps: [
      { press: ["checkbox", "Select alpha"] },
      { focus: ["checkbox", "Select alpha"] },
      { focus: ["button", "Deselect 1 record"] },
      { press: ["button", "Deselect 1 record"] },
    ],
    expect: {
      selection: [],
      absent: [["button", "Archive"]],
      focus: ["checkbox", "Select alpha"],
    },
  },
  {
    id: "ACTION.BAR.3",
    title: "The caller may give the bar its own count, or none",
    part: "ActionBar",
    given: {
      records: MACHINES,
      selection: ["m-1", "m-2"],
      parts: [
        ...SELECTABLE_TABLE,
        {
          part: "ActionBar",
          actions: ["Archive"],
          indicator: "2 machines selected",
        },
      ],
    },
    steps: [],
    expect: { shown: ["2 machines selected"], hidden: ["2 records selected"] },
  },
];

/** Records of several types, a server's page, and what the table announces. */
export const RECORD_CASES: readonly ScenarioCase[] = [
  {
    id: "ROOT.SERVER.1",
    title:
      "A server render subscribes to nothing, asks nothing and writes nothing",
    part: "Root",
    given: {
      records: MACHINES,
      manual: true,
      url: "status=failed",
      scripts: false,
      parts: MACHINE_TABLE,
    },
    steps: [],
    expect: { requests: 0, history: [] },
  },
  {
    id: "ROOT.SERVER.2",
    title: "A server render carries the address's rows, order and pagination",
    part: "Root",
    given: {
      records: FLEET,
      url: "status=running&sort=cores__desc&page=2&size=50",
      scripts: false,
      parts: PAGED_TABLE,
    },
    steps: [],
    expect: {
      rows: 37,
      shown: ["Showing 51–87 out of 87 records"],
      controls: [
        ["columnheader", "Cores", { sort: "descending" }],
        [
          "link",
          "First page",
          { href: "?status=running&sort=cores__desc&page=1&size=50" },
        ],
        ["combobox", "Page", { value: "2", description: "of 2 pages" }],
      ],
      history: [],
    },
  },
  {
    id: "ROOT.SERVER.3",
    title:
      "A source that cannot answer during the server render shows as loading",
    part: "Root",
    given: {
      records: MACHINES,
      manual: true,
      url: "status=running",
      scripts: false,
      parts: MACHINE_TABLE,
    },
    steps: [],
    expect: { shown: ["Loading…"], rows: 0 },
  },
  {
    id: "ROOT.HYDRATE.1",
    title: "The first client drawing equals the server's",
    part: "Root",
    given: {
      records: FLEET,
      url: "status=running&sort=cores__desc&page=2&size=50",
      scripts: false,
      parts: PAGED_TABLE,
    },
    steps: [{ hydrate: true }],
    expect: { rows: 37 },
  },
  {
    id: "ROOT.MOUNT.2",
    title: "Two roots over one provider share one request",
    part: "Root",
    given: {
      records: MACHINES,
      manual: true,
      scripts: false,
      parts: MACHINE_TABLE,
      beside: { parts: MACHINE_TABLE },
    },
    steps: [
      { hydrate: true },
      { beside: { hydrate: true } },
      { answer: { rows: ["m-1", "m-2"], total: 2 } },
    ],
    expect: { requests: 1, rows: 2, beside: { rows: 2 } },
  },
  {
    id: "ROOT.MESSAGES.1",
    title: "One root's own words change nothing in another root",
    part: "Root",
    given: {
      records: MACHINES,
      messages: { pagination: "Pages" },
      parts: PAGINATION,
      beside: { parts: PAGINATION },
    },
    steps: [],
    expect: {
      controls: [["navigation", "Pages"]],
      beside: { controls: [["navigation", "Pagination"]] },
    },
  },
  {
    id: "ROOT.INPUT.1",
    title:
      "Text that does not apply stays in the root it was typed in; an applied value shows in both",
    part: "Root",
    given: {
      records: JOBS,
      manual: true,
      parts: FILTERS,
      beside: { parts: FILTERS },
    },
    steps: [
      { type: "99", on: ["spinbutton", "cpu from"] },
      {
        check: {
          filter: [],
          controls: [["spinbutton", "cpu from", { value: "99" }]],
          beside: { controls: [["spinbutton", "cpu from", { value: "" }]] },
        },
      },
      { type: "8", on: ["spinbutton", "cpu from"] },
    ],
    expect: {
      filter: ["cpu gte 8"],
      controls: [["spinbutton", "cpu from", { value: "8" }]],
      beside: { controls: [["spinbutton", "cpu from", { value: "8" }]] },
    },
  },
  {
    id: "MIXED.CELL.1",
    title:
      "Where a field does not apply to a record's type the cell shows a dash read as Not applicable",
    part: "MixedRecords",
    given: {
      records: WORKLOADS,
      parts: WORKLOAD_TABLE,
    },
    steps: [],
    expect: {
      counts: [[["cell", "Not applicable"], 6]],
      hidden: ["undefined", "null"],
    },
  },
  {
    id: "MIXED.HEADER.1",
    title: "A heading says which record types its field applies to",
    part: "MixedRecords",
    given: {
      records: WORKLOADS,
      parts: WORKLOAD_TABLE,
    },
    steps: [],
    expect: {
      controls: [
        ["columnheader", "Cores", { description: "Applies to vm" }],
        ["columnheader", "Image", { description: "Applies to container" }],
      ],
    },
  },
  {
    id: "MIXED.CELL.3",
    title: "A record that returns as another type redraws its cells",
    part: "MixedRecords",
    given: {
      records: WORKLOADS,
      manual: true,
      parts: WORKLOAD_TABLE,
    },
    steps: [
      { answer: { rows: ["w-1"], total: 1 } },
      { check: { controls: [["cell", "ubuntu/24.04"]] } },
      { refresh: true },
      {
        answer: {
          rows: [
            {
              id: "w-1",
              name: "web",
              type: "vm",
              cores: 4,
            },
          ],
          total: 1,
        },
      },
    ],
    expect: {
      controls: [
        ["cell", "4"],
        ["cell", "Not applicable"],
      ],
      absent: [["cell", "ubuntu/24.04"]],
    },
  },
  {
    id: "SAY.SORT.1",
    title: "Leaving the reader's order says the source's own",
    part: "Announcer",
    given: {
      records: MACHINES,
      query: "sort=name__desc",
      defaultSort: [{ field: "cores", direction: "desc" }],
      parts: [
        {
          part: "Table",
          id: "t",
          label: "Machines",
          columns: [
            { id: "name", field: "name", header: "Name", sortable: true },
            { id: "status", field: "status", header: "Status" },
          ],
        },
      ],
    },
    steps: [{ press: ["button", "Name"] }],
    expect: {
      sort: [],
      said: ["Sorted by the source's own order: cores, descending."],
    },
  },
  {
    id: "SAY.QUIET.1",
    title: "A page turn is left to the pagination summary",
    part: "Announcer",
    given: {
      records: MACHINES,
      manual: true,
      query: "page=1&size=2",
      parts: PAGED_TABLE,
    },
    steps: [
      { answer: { rows: ["m-1", "m-2"], total: 4 } },
      { press: ["button", "Next page"] },
      { answer: { rows: ["m-1", "m-2"], total: 4 } },
    ],
    expect: {
      controls: [["status", null, { text: "Showing 3–4 out of 4 records" }]],
      said: [],
    },
  },
  {
    id: "SAY.ROOT.1",
    title: "Only the root that made a change says it",
    part: "Announcer",
    given: {
      records: MACHINES,
      parts: MACHINE_TABLE,
      beside: { parts: MACHINE_TABLE },
    },
    steps: [{ press: ["button", "Name"] }],
    expect: {
      sort: ["name asc"],
      said: ["Sorted by name, ascending."],
      beside: {
        said: [],
        controls: [["columnheader", "Name", { sort: "ascending" }]],
      },
    },
  },
];

/** The example API's REST endpoint, under the table and its controls. */
export const ENDPOINT_CASES: readonly ScenarioCase[] = [
  {
    id: "DATA.REST.1",
    title: "Over REST each change asks the endpoint, which counts exactly",
    part: "Table",
    given: {
      records: EXAMPLE_MACHINES,
      facets: ["status", "cores"],
      query: "page=1&size=5",
      endpoint: "live",
      parts: [{ part: "Filters" }, ...EXAMPLE_TABLE],
    },
    steps: [
      {
        check: {
          controls: [
            ["status", null, { text: "Showing 1–5 out of 12 records" }],
          ],
        },
      },
      { press: ["checkbox", "failed", { in: "Status is any of" }] },
    ],
    expect: {
      controls: [["status", null, { text: "Showing 1–3 out of 3 records" }]],
    },
  },
  {
    id: "DATA.REST.2",
    title:
      "A failed next page keeps the rows on screen under the endpoint's reason",
    part: "Table",
    given: {
      records: EXAMPLE_MACHINES,
      facets: ["status", "cores"],
      query: "page=1&size=5",
      endpoint: "first-page-only",
      parts: EXAMPLE_TABLE,
    },
    steps: [{ press: ["button", "Next page"] }],
    expect: {
      shown: [
        "These records do not match the current query: the machines past the first page are unavailable.",
      ],
      controls: [
        ["table", "Machines", { busy: false }],
        ["cell", "alder.example.com"],
      ],
    },
  },
  {
    id: "DATA.REST.3",
    title: "An operator the endpoint does not offer has no control",
    part: "Filters",
    given: {
      records: EXAMPLE_MACHINES,
      facets: ["status", "cores"],
      query: "page=1&size=5",
      endpoint: "live",
      parts: [{ part: "Filters" }, ...EXAMPLE_TABLE],
    },
    steps: [],
    expect: {
      controls: [["textbox", "Host contains"]],
      absent: [["textbox", "Owner contains"]],
    },
  },
];
