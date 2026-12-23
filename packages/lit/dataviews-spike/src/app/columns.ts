import { html } from "lit";
import type { AnyColumn, DataTableColumn } from "../lib/types.js";
import type { Cve } from "./cves.js";
import "./CvePriority.js";

const typed: readonly DataTableColumn<Cve>[] = [
  {
    field: "id",
    header: "CVE",
    sortable: true,
    cell: ({ value }) =>
      html`<a href=${`https://ubuntu.com/security/${value}`}>${value}</a>`,
  },
  { field: "package", header: "Package", sortable: true },
  {
    field: "priority",
    header: "Priority",
    sortable: true,
    cell: ({ value }) =>
      html`<app-cve-priority .level=${value}></app-cve-priority>`,
  },
  {
    field: "score",
    header: "Score",
    sortable: true,
    // `value` is `number | null` here, from the record type.
    cell: ({ value }) => (value === null ? "–" : value.toFixed(1)),
  },
  { field: "published", header: "Published", sortable: true },
];

// Debt: the element is not generic, so the record type ends here.
export const columns = typed as readonly AnyColumn[];

/** The same columns, with the priority drawn by the page through slots. */
export const slottedColumns: readonly AnyColumn[] = columns.map((column) =>
  column.field === "priority" ? { ...column, slotted: true } : column,
);

/** The same columns, whose edges move. */
export const resizableColumns: readonly AnyColumn[] = columns.map((column) => ({
  ...column,
  resizable: true,
  sizing: { kind: "flex", weight: 1, minPx: 80 },
}));
