import type { QueryBar } from "@canonical/dataviews-core/bindings";
import type { QueryChipProps } from "../../../../../../../component/QueryChip/index.js";

type OwnProps = {
  /** The id of the clause the chip shows. */
  readonly id: string;
  /** The query bar, which holds the clause and takes the chip's commands. */
  readonly bar: Pick<
    QueryBar,
    "state" | "edit" | "remove" | "type" | "focused"
  >;
};

/** Props of one clause's chip. The rest reach the chip's root. */
export type QueryBarChipProps = OwnProps &
  Omit<
    QueryChipProps,
    | keyof OwnProps
    | "label"
    | "severity"
    | "children"
    | "onRemove"
    | "removeLabel"
    | "removeHref"
  >;
