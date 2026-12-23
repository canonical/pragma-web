import type {
  Filters,
  FiltersControl,
} from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";

type OwnProps = {
  /** The conjuncts, each beyond the one its control edits. */
  readonly conjuncts: FiltersControl["further"];
  readonly filters: Pick<Filters, "choose">;
};

/** Props of a control's further conjuncts, and the native props of its `ul`. */
export type FurtherConjunctsProps = OwnProps &
  Omit<ComponentProps<"ul">, keyof OwnProps | "children">;
