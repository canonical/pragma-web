import type { Filters, FiltersState } from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";

type OwnProps = {
  readonly refusals: FiltersState["refusals"];
  readonly filters: Pick<Filters, "choose">;
};

/** Props of what a link asked for and did not get, and those of its `div`. */
export type LinkRefusalsProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
