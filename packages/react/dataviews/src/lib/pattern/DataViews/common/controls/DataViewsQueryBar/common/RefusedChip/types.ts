import type { QueryGroup } from "@canonical/dataviews-core";
import type { QueryRefusedClause } from "@canonical/dataviews-core/bindings";
import type { QueryChipProps } from "../../../../../../../component/QueryChip/index.js";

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
    | "severity"
    | "onRemove"
    | "removeHref"
    | "removeLabel"
    | "children"
  >;
