import type { QueryGroup } from "@canonical/dataviews-core";
import type { ComponentProps } from "react";
import type { UseAnnounceOutcomeResult } from "../../../../hooks/index.js";

type OwnProps = {
  /** The query group the filter is added to. */
  readonly group: QueryGroup;
  /** Says the clause added, with the count once the result lands. */
  readonly announceOutcome: UseAnnounceOutcomeResult;
  /** Called with the id of the chip the filter added became. */
  readonly onAdded: (clauseId: string) => void;
};

/** Props of the sheet's "Add filter" walk, and the native props of its root. */
export type AddFilterWalkProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
