import type { Snippet } from "svelte";
import type { HTMLSelectAttributes } from "svelte/elements";
import type { SelectOption } from "../types.js";

/**
 * Either data-driven `options` (flat options and/or labelled option groups) or
 * template-driven `children` (`<option>` / `<optgroup>` markup).
 */
export type SelectContentProps<Value extends string = string> =
  | {
      /** Options or labelled option groups to render inside the `<select>`. */
      options: readonly SelectOption<Value>[];
      children?: never;
    }
  | {
      options?: never;
      /** Custom `<option>` and `<optgroup>` markup rendered inside the `<select>`. */
      children: Snippet;
    };

/** Props for the presentational Select input. */
export type SelectInputProps<Value extends string = string> = Omit<
  HTMLSelectAttributes,
  "value" | "children"
> &
  SelectContentProps<Value> & {
    /**
     * The selected value: a single value, or an array of values when `multiple`.
     * Bindable.
     */
    value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
  };
