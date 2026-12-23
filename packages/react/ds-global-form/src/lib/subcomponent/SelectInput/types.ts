import type { ComponentProps, ReactNode } from "react";
import type { SelectOption } from "../types.js";

/**
 * Either data-driven `options` (flat options and/or labelled option groups) or
 * template-driven `children` (`<option>` / `<optgroup>` elements).
 */
export type SelectContentProps<Value extends string = string> =
  | {
      /** Options or labelled option groups to render inside the `<select>`. */
      options: readonly SelectOption<Value>[];
      children?: never;
    }
  | {
      options?: never;
      /** Custom `<option>` and `<optgroup>` elements rendered inside the `<select>`. */
      children: ReactNode;
    };

/** Props for the presentational Select input (no react-hook-form). */
export type SelectInputProps<Value extends string = string> = Omit<
  ComponentProps<"select">,
  "options" | "children" | "value" | "defaultValue"
> &
  SelectContentProps<Value> & {
    /** Selected value (a single value, or an array when `multiple`). */
    value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
    /** Initial selected value for an uncontrolled select. */
    defaultValue?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
  };
