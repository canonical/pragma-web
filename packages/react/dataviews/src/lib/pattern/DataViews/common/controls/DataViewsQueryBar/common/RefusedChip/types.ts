import type { QueryGroup } from "@canonical/dataviews-core";
import type { QueryChipProps } from "../../../../../../../component/QueryChip/index.js";
import type { QueryRefusedClause } from "../../types.js";

type OwnProps = {
  /** The parameter the link carried, and why it was refused. */
  readonly clause: QueryRefusedClause;
  /** The query group the chip reads its refusal from. */
  readonly group: QueryGroup;
  /** Called with the clause by the clear control. */
  readonly onClear: (clause: QueryRefusedClause) => void;
};

/** Props of a refused filter or search's chip, and its chip's. */
export type RefusedChipProps = OwnProps &
  Omit<
    QueryChipProps,
    | keyof OwnProps
    | "id"
    | "label"
    | "criticality"
    | "onRemove"
    | "removeHref"
    | "removeLabel"
    | "children"
  >;
