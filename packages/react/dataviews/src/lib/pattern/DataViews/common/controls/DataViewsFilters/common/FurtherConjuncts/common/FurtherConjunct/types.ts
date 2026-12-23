import type {
  Filters,
  FiltersControl,
} from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";

type OwnProps = {
  readonly conjunct: FiltersControl["further"][number];
  readonly filters: Pick<Filters, "choose">;
};

/** Props of one further conjunct, and the native props of its `li`. */
export type FurtherConjunctProps = OwnProps &
  Omit<ComponentProps<"li">, keyof OwnProps | "children">;
