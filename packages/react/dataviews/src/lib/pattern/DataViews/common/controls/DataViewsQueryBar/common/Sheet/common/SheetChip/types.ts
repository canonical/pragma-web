import type { QueryBarClause } from "@canonical/dataviews-core/bindings";

/** Props of one read-only chip in the sheet. */
export type SheetChipProps = {
  /** The clause the chip shows, as the bar words it. */
  readonly clause: QueryBarClause;
  /** Called with the clause's id by the chip's remove control. */
  readonly onRemove: (clauseId: string) => void;
};
