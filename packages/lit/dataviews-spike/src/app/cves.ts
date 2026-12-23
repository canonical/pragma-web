import {
  createCollection,
  declareCapabilities,
} from "@canonical/dataviews-core";

export const PRIORITIES = [
  "critical",
  "high",
  "medium",
  "low",
  "negligible",
] as const;

/** One record of Ubuntu's public CVE list. */
export type Cve = {
  readonly id: string;
  readonly package: string | null;
  readonly priority: string;
  readonly score: number | null;
  readonly published: string | null;
};

export const cves = createCollection({
  identify: (cve: Cve) => cve.id,
  fields: [
    { field: "id", kind: "text" },
    { field: "package", kind: "text" },
    {
      field: "priority",
      kind: "choices",
      label: "Priority",
      options: PRIORITIES,
    },
    { field: "score", label: "Score", kind: "number", min: 0, max: 10 },
    { field: "published", kind: "date" },
  ],
});

const DEFAULT_SORT = [{ field: "published", direction: "desc" }] as const;

export { DEFAULT_SORT };

/** What the endpoint can execute, as the client must declare it by hand. */
export const capabilities = declareCapabilities(cves, {
  filter: { priority: true, score: true },
  search: ["id", "package"],
  sort: {
    fields: ["id", "package", "priority", "score", "published"],
    terms: null,
    default: DEFAULT_SORT,
  },
  counts: { pageable: "exact", matched: "exact" },
});
