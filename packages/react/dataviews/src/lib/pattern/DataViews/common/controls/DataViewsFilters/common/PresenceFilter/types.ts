import type { ComponentProps } from "react";
import type { FilterControlProps } from "../types.js";

/** Props of one presence filter: its own, and the native props of its root. */
export type PresenceFilterProps = FilterControlProps<"presence"> &
  Omit<
    ComponentProps<"fieldset">,
    keyof FilterControlProps<"presence"> | "children"
  >;
