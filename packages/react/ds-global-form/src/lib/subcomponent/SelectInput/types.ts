import type { ComponentProps, ReactNode } from "react";
import type { SelectOption } from "../types.js";

/**
 * Either data-driven `options` (flat options and/or labelled option groups) or
 * template-driven `children` (`<option>` / `<optgroup>` elements).
 */
export type SelectContentProps =
  | {
      /** Options or labelled option groups to render inside the `<select>`. */
      options: readonly SelectOption[];
      children?: never;
    }
  | {
      options?: never;
      /** Custom `<option>` and `<optgroup>` elements rendered inside the `<select>`. */
      children: ReactNode;
    };

/** Props for the presentational Select input (no react-hook-form). */
export type SelectInputProps = Omit<
  ComponentProps<"select">,
  "options" | "children"
> &
  SelectContentProps;
