import type { ComponentProps } from "react";
import type { FilterControlProps } from "../types.js";

/** Props of one text filter: its own, and the native props of its root. */
export type TextFilterProps = FilterControlProps<"text"> &
  Omit<ComponentProps<"div">, keyof FilterControlProps<"text"> | "children">;
