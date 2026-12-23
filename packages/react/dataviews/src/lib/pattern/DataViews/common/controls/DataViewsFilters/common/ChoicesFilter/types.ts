import type { ComponentProps } from "react";
import type { FilterControlProps } from "../types.js";

/** Props of one set of checkboxes: its own, and the native props of its root. */
export type ChoicesFilterProps = FilterControlProps<"choices"> &
  Omit<
    ComponentProps<"fieldset">,
    keyof FilterControlProps<"choices"> | "children"
  >;
