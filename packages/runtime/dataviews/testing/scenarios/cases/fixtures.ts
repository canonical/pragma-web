/** The records and the pages the cases share. */

import { createCollection } from "../../../src/lib/collection/index.js";
import { machineCollection } from "../../examples/machines/index.js";
import readId from "../../readId.js";
import type { CaseRecords, CaseView, ScenarioSetup } from "./types.js";

/** What every case calls a record, so its words read the same. */
const noun = { singular: "record", plural: "records" };

/** Two machines, their status and their cores. */
export const MACHINES: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    fields: [
      { field: "name", kind: "text" },
      { field: "status", kind: "choices", options: ["failed", "running"] },
      { field: "cores", kind: "number", min: 0 },
    ],
  }),
  rows: [
    { id: "m-1", name: "alpha", status: "running", cores: 4 },
    { id: "m-2", name: "beta", status: "failed", cores: 8 },
  ],
};

/** 130 machines: every third failed, each with as many cores as its number. */
export const FLEET: CaseRecords = {
  collection: MACHINES.collection,
  rows: Array.from({ length: 130 }, (_, index) => {
    const number = String(index + 1).padStart(3, "0");
    return {
      id: `m-${number}`,
      name: `host-${number}`,
      status: (index + 1) % 3 === 0 ? "failed" : "running",
      cores: index + 1,
    };
  }),
};

/** Three jobs: a field of every kind, for the filters. */
export const JOBS: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    fields: [
      {
        field: "status",
        kind: "choices",
        options: ["failed", "cancelled", "ready"],
      },
      { field: "cpu", kind: "number", min: 0, max: 64 },
      { field: "updated", kind: "date" },
      { field: "owner", kind: "presence" },
      { field: "name", kind: "text" },
    ],
  }),
  rows: [
    { id: "a", status: "failed", cpu: 4, name: "web-01" },
    { id: "b", status: "failed", cpu: 16, name: "web-02" },
    { id: "c", status: "ready", cpu: 8, name: "api" },
  ],
};

/** The jobs, two of their fields with a label of their own. */
export const LABELLED_JOBS: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    fields: [
      {
        field: "status",
        label: "Status",
        kind: "choices",
        options: ["failed", "cancelled", "ready"],
      },
      { field: "cpu", label: "CPU", kind: "number", min: 0, max: 64 },
    ],
  }),
  rows: JOBS.rows,
};

/** Three hosts, for the query bar: memory is held in MiB, shown in either. */
export const HOSTS: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    fields: [
      {
        field: "status",
        kind: "choices",
        options: ["deployed", "ready", "broken"],
      },
      { field: "pool", kind: "choices", options: ["default", "gpu"] },
      {
        field: "tags",
        kind: "choices",
        options: ["ex-gpu", "ex-nvme", "ex-ssd"],
        multiple: true,
      },
      {
        field: "memory",
        kind: "number",
        min: 0,
        max: 1_048_576,
        units: {
          base: "MiB",
          display: [
            { symbol: "MiB", factor: 1 },
            { symbol: "GiB", factor: 1024 },
          ],
        },
      },
      { field: "owner", kind: "presence" },
      { field: "name", kind: "text" },
      { field: "seen", kind: "date" },
    ],
  }),
  rows: [
    {
      id: "h1",
      name: "web-1",
      status: "deployed",
      pool: "gpu",
      tags: ["ex-gpu"],
      memory: 65_536,
      owner: "ana",
      seen: "2026-01-02",
    },
    {
      id: "h2",
      name: "web-2",
      status: "ready",
      pool: "default",
      tags: [],
      memory: 8192,
      seen: "2026-02-02",
    },
    {
      id: "h3",
      name: "db-1",
      status: "broken",
      pool: "gpu",
      tags: ["ex-gpu"],
      memory: 16_384,
      owner: "ben",
      seen: "2026-03-02",
    },
  ],
};

/** Records whose one choice has options only the source knows. */
export const ZONES: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    fields: [{ field: "zone", kind: "choices" }],
  }),
  rows: [],
};

/** Records whose one choice has more options than a list shows unsearched. */
export const POOLS: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    fields: [
      {
        field: "pool",
        kind: "choices",
        options: Array.from(
          { length: 12 },
          (_, index) => `pool-${String(index + 1).padStart(2, "0")}`,
        ),
      },
    ],
  }),
  rows: [],
};

/** Six instances of two types, each with a field the other lacks. */
export const WORKLOADS: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    discriminator: "type",
    fields: [
      { field: "name", kind: "text" },
      { field: "type", kind: "choices", options: ["container", "vm"] },
      { field: "image", kind: "text", appliesTo: ["container"] },
      { field: "cores", kind: "number", min: 1, appliesTo: ["vm"] },
    ],
  }),
  rows: [
    { id: "w-1", name: "web", type: "container", image: "ubuntu/24.04" },
    { id: "w-2", name: "db", type: "vm", cores: 8 },
    { id: "w-3", name: "cache", type: "container", image: "alpine/3.20" },
    { id: "w-4", name: "build", type: "vm", cores: 16 },
    { id: "w-5", name: "proxy", type: "container", image: "debian/12" },
    { id: "w-6", name: "ci", type: "vm", cores: 4 },
  ],
};

/** One record whose values are no text: a boolean, an object, and none. */
export const SHAPES: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    fields: [
      { field: "name", kind: "text" },
      { field: "ready", kind: "presence" },
    ],
  }),
  rows: [{ id: "s-1", name: "square", ready: false, shape: { sides: 4 } }],
};

/** The machines' saved views. */
export const MACHINE_VIEWS: readonly CaseView[] = [
  { id: "failed", name: "Failed", query: "status=failed" },
  { id: "running", name: "Running", query: "status=running" },
];

/** The machines' columns: the name heads each row. */
export const MACHINE_COLUMNS = [
  {
    id: "name",
    field: "name",
    header: "Name",
    sortable: true,
    rowHeader: true,
  },
  { id: "status", field: "status", header: "Status", sortable: true },
  { id: "cores", field: "cores", header: "Cores", sortable: true },
];

/** The table of machines, alone on its page. */
export const MACHINE_TABLE: ScenarioSetup["parts"] = [
  { part: "Table", id: "t", label: "Machines", columns: MACHINE_COLUMNS },
];

/** The table of machines, each row with a checkbox. */
export const SELECTABLE_TABLE: ScenarioSetup["parts"] = [
  {
    part: "Table",
    id: "t",
    label: "Machines",
    columns: MACHINE_COLUMNS,
    selectable: true,
  },
];

/** The table of machines with its settings menu. */
export const SETTINGS_TABLE: ScenarioSetup["parts"] = [
  {
    part: "Table",
    id: "t",
    label: "Machines",
    columns: MACHINE_COLUMNS,
    settings: true,
  },
];

/** The table of machines with the pages' controls. */
export const PAGED_TABLE: ScenarioSetup["parts"] = [
  ...MACHINE_TABLE,
  { part: "Pagination" },
];

/** The table of instances. */
export const WORKLOAD_TABLE: ScenarioSetup["parts"] = [
  {
    part: "Table",
    id: "w",
    label: "Instances",
    columns: [
      { id: "name", field: "name", header: "Name", rowHeader: true },
      { id: "type", field: "type", header: "Type" },
      { id: "image", field: "image", header: "Image" },
      { id: "cores", field: "cores", header: "Cores" },
    ],
  },
];

/** The query bar, alone on its page. */
export const QUERY_BAR: ScenarioSetup["parts"] = [{ part: "QueryBar" }];

/** The filters, alone on their page. */
export const FILTERS: ScenarioSetup["parts"] = [{ part: "Filters" }];

/** The search, alone on its page. */
export const SEARCH: ScenarioSetup["parts"] = [
  { part: "Search", label: "Search jobs" },
];

/** The sort panel, alone on its page. */
export const SORT_PANEL: ScenarioSetup["parts"] = [{ part: "SortPanel" }];

/** The pages' controls, alone on their page. */
export const PAGINATION: ScenarioSetup["parts"] = [{ part: "Pagination" }];

/** The saved views, alone on their page. */
export const SAVED_VIEWS: ScenarioSetup["parts"] = [{ part: "SavedViews" }];

/** The example API's machines: its endpoint holds the rows. */
export const EXAMPLE_MACHINES: CaseRecords = {
  collection: createCollection({
    identify: readId,
    noun,
    fields: machineCollection.schema.fields,
  }),
  rows: [],
};

/** The table of the example machines, and its pages. */
export const EXAMPLE_TABLE: ScenarioSetup["parts"] = [
  {
    part: "Table",
    id: "t",
    label: "Machines",
    columns: [
      { id: "name", field: "name" },
      { id: "status", field: "status" },
      { id: "cores", field: "cores" },
    ],
  },
  { part: "Pagination" },
];
