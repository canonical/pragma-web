import type { QueryBarSheet } from "@canonical/dataviews-core/bindings";
import type { ComponentProps } from "react";

type OwnProps = {
  /** The sheet's machine, which holds the walk. */
  readonly sheet: QueryBarSheet;
};

/** Props of the sheet's "Add filter" walk, and the native props of its root. */
export type AddFilterWalkProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
