/**
 * Fixture data for the React tests: the counts block complete local input
 * declares and what the machine sources declare; the collections, hosts and
 * workloads the suites mount over; the location a server render is drawn
 * at; and the Filters stories the story harnesses play and check. Each
 * helper that builds a fixture is a file of its own beside this one.
 */

import {
  type CapabilityDeclaration,
  type CountCapabilities,
  createCollection,
  declareCapabilities,
  type SourceCapabilities,
} from "@canonical/dataviews-core";
import {
  type Machine,
  type MachineFields,
  machines,
  type Workload,
} from "@canonical/dataviews-core/testing";
import elementAt from "./elementAt.js";
import type { QuickHost } from "./types.js";

/** Both counts answered exactly, as complete local input answers them. */
export const COUNTED_EXACTLY: CountCapabilities = Object.freeze({
  pageable: "exact",
  matched: "exact",
});

/** What every machine declaration shares: its filters, its search and its counts. */
export const MACHINE_DECLARATION = {
  filter: { status: ["isAny"], cores: ["gte", "lte"] },
  search: ["name"],
  counts: COUNTED_EXACTLY,
} as const satisfies CapabilityDeclaration<MachineFields>;

/** What the fixture source declares: it filters, searches and orders by `name` alone. */
export const MACHINE_CAPABILITIES: SourceCapabilities = declareCapabilities(
  machines,
  {
    ...MACHINE_DECLARATION,
    sort: { fields: ["name"], terms: 1, tiebreak: "opaque" },
  },
);

/** Racks: a collection no machine provider is built over. */
export const RACK_COLLECTION = createCollection({
  identify: (rack: { readonly id: string }) => rack.id,
  fields: [{ field: "zone", kind: "choices", options: ["a", "b"] }],
});

/**
 * Another collection of the machine records: the record types agree, the
 * collections do not.
 */
export const RACKED_MACHINE_COLLECTION = createCollection({
  identify: (machine: Machine) => machine.id,
  fields: [{ field: "name", kind: "text" }],
});

/**
 * The URL a server render and the hydration over it answer: running
 * machines ordered by cores, the second page of fifty.
 */
export const SERVER_RENDER_HREF =
  "/machines?status=running&sort=cores__desc&page=2&size=50";

/** The Filters stories drawing facets, primary fields and the none-of set. */
export const FACETED_FILTER_STORIES: ReadonlySet<string> = new Set([
  "CountsBesideOptions",
  "NoneOfApplied",
  "PrimaryFilters",
]);

/** Twelve pools: more than a filter's panel lists without a search. */
const POOLS = Array.from(
  { length: 12 },
  (_, index) => `pool-${String(index + 1).padStart(2, "0")}`,
);

/**
 * The quick filters' collection: a choice of one among four, one among
 * twelve, a list of three tags, a choice whose options are the server's,
 * memory in MiB typed in MiB or GiB, a date, a text and a presence.
 */
export const quickHostCollection = createCollection({
  identify: (host: QuickHost) => host.id,
  fields: [
    {
      field: "status",
      kind: "choices",
      options: ["deployed", "ready", "commissioning", "broken"],
    },
    { field: "pool", kind: "choices", options: POOLS },
    {
      field: "tags",
      kind: "choices",
      options: ["ex-gpu", "ex-nvme", "ex-ssd"],
      multiple: true,
    },
    { field: "zone", kind: "choices" },
    {
      field: "memory",
      kind: "number",
      min: 0,
      units: {
        base: "MiB",
        display: [
          { symbol: "MiB", factor: 1 },
          { symbol: "GiB", factor: 1024 },
        ],
      },
    },
    { field: "seen", kind: "date" },
    { field: "name", kind: "text" },
    { field: "owner", kind: "presence" },
  ],
});

const STATUSES = ["deployed", "ready", "commissioning", "broken"] as const;
const TAGS = [["ex-gpu"], ["ex-nvme", "ex-ssd"], []] as const;

/** Twelve hosts, each taking the next status, pool, tag set and zone. */
export const quickHosts: readonly QuickHost[] = Array.from(
  { length: 12 },
  (_, index): QuickHost => {
    const host = {
      id: `h${index + 1}`,
      name: `ex-host-${index + 1}`,
      status: STATUSES.at(index % STATUSES.length) as string,
      pool: POOLS.at(index) as string,
      tags: TAGS.at(index % TAGS.length) as readonly string[],
      zone: index % 2 === 0 ? "east" : "west",
      memory: 4096 * (index + 1),
      seen: `2026-${String(index + 1).padStart(2, "0")}-01`,
    };
    return index % 3 === 0 ? { ...host, owner: "ex:ana" } : host;
  },
);

/** One container and one virtual machine. */
export const WORKLOAD_RECORDS: readonly Workload[] = [
  {
    id: "w-1",
    name: "web",
    type: "container",
    image: "ubuntu/24.04",
    host: { region: "eu-west" },
  },
  { id: "w-2", name: "db", type: "vm", cores: 4, host: { region: "eu-west" } },
];

/** The container `w-1` returning under its id as the virtual machine. */
export const WORKLOAD_RETYPED: Workload = {
  ...elementAt(WORKLOAD_RECORDS, 1),
  id: "w-1",
};
