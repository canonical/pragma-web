import type { ComponentProps } from "react";
import type { FilterControlProps } from "../types.js";

/** Props of one bound: its own, and the native props of its root. */
export type BoundFilterProps = FilterControlProps<"number" | "date"> &
  Omit<
    ComponentProps<"div">,
    keyof FilterControlProps<"number" | "date"> | "children"
  >;
