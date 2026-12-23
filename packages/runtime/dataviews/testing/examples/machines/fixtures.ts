/**
 * The example machines: the twelve records and the collection they belong
 * to, six spare machines whose memory, owner and tags show the operators
 * beyond the machines' own fields, and the query bar's sixty. Hosts are
 * `example.com` and people are `ex:*` personas; each example source is built
 * by its own factory beside this file.
 */

import { createCollection } from "../../../src/lib/index.js";
import buildBarMachines from "./buildBarMachines.js";
import { MACHINE_NOUN } from "./constants.js";
import type {
  BarMachine,
  Machine,
  PooledMachine,
  SpareMachine,
} from "./types.js";

/**
 * Twelve story machines, every status represented; one story pages them by five.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const storyMachines = [
  {
    id: "m-01",
    name: "alder.example.com",
    status: "running",
    region: "eu-west-1",
    cores: 4,
    owner: "ex:ana",
    note: "Nominal.",
  },
  {
    id: "m-02",
    name: "birch.example.com",
    status: "failed",
    region: "eu-west-1",
    cores: 8,
    owner: "ex:ben",
    note: "Commissioning stopped after the second reboot; the storage controller did not enumerate any of its attached disks.",
  },
  {
    id: "m-03",
    name: "cedar.example.com",
    status: "running",
    region: "us-east-2",
    cores: 16,
    owner: "ex:cai",
    note: "Nominal.",
  },
  {
    id: "m-04",
    name: "dogwood.example.com",
    status: "pending",
    region: "us-east-2",
    cores: 2,
    owner: "ex:dia",
    note: "Waiting on an address from the upstream pool.",
  },
  {
    id: "m-05",
    name: "elm.example.com",
    status: "running",
    region: "ap-south-1",
    cores: 32,
    owner: "ex:eze",
    note: "Nominal.",
  },
  {
    id: "m-06",
    name: "fir.example.com",
    status: "failed",
    region: "ap-south-1",
    cores: 4,
    owner: "ex:fay",
    note: "Power driver reported the outlet as off while the machine answered on the network.",
  },
  {
    id: "m-07",
    name: "gum.example.com",
    status: "running",
    region: "eu-west-1",
    cores: 8,
    owner: "ex:gil",
    note: "Nominal.",
  },
  {
    id: "m-08",
    name: "hazel.example.com",
    status: "pending",
    region: "us-east-2",
    cores: 16,
    owner: "ex:hen",
    note: "Queued behind two other deployments in the same rack.",
  },
  {
    id: "m-09",
    name: "ironwood.example.com",
    status: "running",
    region: "ap-south-1",
    cores: 64,
    owner: "ex:ivy",
    note: "Nominal.",
  },
  {
    id: "m-10",
    name: "juniper.example.com",
    status: "failed",
    region: "eu-west-1",
    cores: 2,
    owner: "ex:jun",
    note: "Disk self-test reported reallocated sectors on both attached drives.",
  },
  {
    id: "m-11",
    name: "karri.example.com",
    status: "running",
    region: "us-east-2",
    cores: 4,
    owner: "ex:kit",
    note: "Nominal.",
  },
  {
    id: "m-12",
    name: "larch.example.com",
    status: "pending",
    region: "ap-south-1",
    cores: 8,
    owner: "ex:lex",
    note: "Nominal.",
  },
] as const satisfies readonly Machine[];

/**
 * The machine collection, declared once at module scope: its schema —
 * every field with its kind, which decides both the filter control a field
 * offers (text is filtered by what it contains) and how an ordered term over
 * it compares — its default labels, and the identity every machine
 * carries. It is the witness every story's provider is built over and
 * every custom child names.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const machineCollection = createCollection({
  identify: (machine: Machine) => machine.id,
  noun: MACHINE_NOUN,
  fields: [
    {
      field: "status",
      kind: "choices",
      label: "Status",
      options: ["running", "failed", "pending"],
    },
    { field: "cores", kind: "number", label: "Cores", min: 1 },
    { field: "name", kind: "text", label: "Host" },
    { field: "region", kind: "text", label: "Region" },
    { field: "owner", kind: "text", label: "Owner" },
  ],
});

// Annotated, not `as const`: inferred as a tuple of literals, TypeScript 7.1
// takes the rows' literal types over the collection's `SpareMachine` in
// `createArraySource`, and the two no longer match.
/**
 * Six spare machines: memory in MiB, an owner some have and some do not,
 * and the tags each lists.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const spareMachines: readonly SpareMachine[] = [
  {
    id: "s-01",
    name: "web-01.example.com",
    memory: 4096,
    owner: "ex:ana",
    tags: ["ex-gpu", "ex-nvme"],
  },
  { id: "s-02", name: "web-02.example.com", memory: 16_384, tags: ["ex-gpu"] },
  {
    id: "s-03",
    name: "db-01.example.com",
    memory: 65_536,
    owner: "ex:ben",
    tags: ["ex-nvme"],
  },
  { id: "s-04", name: "db-02.example.com", memory: 32_768, tags: [] },
  {
    id: "s-05",
    name: "cache-01.example.com",
    memory: 8192,
    owner: "ex:cai",
    tags: ["ex-gpu", "ex-nvme"],
  },
  { id: "s-06", name: "spare.example.net", memory: 2048, tags: ["ex-nvme"] },
];

/**
 * The spare machines' collection: a text name, memory measured in MiB and
 * typed in MiB or GiB, whether an owner is set, and a list of tags, each
 * with its label.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const spareMachineCollection = createCollection({
  identify: (machine: SpareMachine) => machine.id,
  noun: MACHINE_NOUN,
  fields: [
    { field: "name", kind: "text", label: "Host" },
    {
      field: "memory",
      kind: "number",
      label: "Memory",
      min: 0,
      units: {
        base: "MiB",
        display: [
          { symbol: "MiB", factor: 1 },
          { symbol: "GiB", factor: 1024 },
        ],
      },
    },
    { field: "owner", kind: "presence", label: "Owner" },
    {
      field: "tags",
      kind: "choices",
      label: "Tags",
      options: ["ex-gpu", "ex-nvme"],
      multiple: true,
    },
  ],
});

/**
 * The query bar's sixty machines, shaped after MAAS.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const barMachines: readonly BarMachine[] = buildBarMachines();

/**
 * The query bar's machine collection: a status, memory in MiB typed in MiB
 * or GiB, a list of tags, whether an owner is set, the host name and the
 * date it was deployed — one field of each kind.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const barMachineCollection = createCollection({
  identify: (machine: BarMachine) => machine.id,
  noun: MACHINE_NOUN,
  fields: [
    {
      field: "status",
      kind: "choices",
      options: ["deployed", "ready", "commissioning", "allocated", "broken"],
    },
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
    {
      field: "tags",
      kind: "choices",
      options: ["ex-gpu", "ex-nvme", "ex-ssd"],
      multiple: true,
    },
    { field: "owner", kind: "presence" },
    { field: "hostname", kind: "text" },
    { field: "deployed", kind: "date" },
  ],
});

/** The twelve pools the pooled machines take in turn. */
const POOLS = Array.from(
  { length: 12 },
  (_, index) => `ex-pool-${String(index + 1).padStart(2, "0")}`,
);

/**
 * The query bar's sixty machines, each in the next of twelve pools.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const pooledMachines: readonly PooledMachine[] = barMachines.map(
  (machine, index) => ({
    ...machine,
    pool: POOLS.at(index % POOLS.length) as string,
  }),
);

/**
 * The quick filters' machine collection: the query bar's fields and a pool,
 * one of twelve, more than a filter's panel lists without a search.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export const pooledMachineCollection = createCollection({
  identify: (machine: PooledMachine) => machine.id,
  noun: MACHINE_NOUN,
  fields: [
    ...barMachineCollection.schema.fields,
    { field: "pool", kind: "choices", options: POOLS },
  ],
});
