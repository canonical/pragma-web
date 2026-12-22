import type { Snippet } from "svelte";
import type { HTMLSelectAttributes } from "svelte/elements";
import type { SelectOption } from "../types.js";

/**
 * Either data-driven `options` (flat options and/or labelled option groups) or
 * template-driven `children` (`<option>` / `<optgroup>` markup).
 */
export type SelectContentProps =
  | {
      /** Options or labelled option groups to render inside the `<select>`. */
      options: readonly SelectOption[];
      children?: never;
    }
  | {
      options?: never;
      /** Custom `<option>` and `<optgroup>` markup rendered inside the `<select>`. */
      children: Snippet;
    };

/** Props for the presentational Select input. */
export type SelectInputProps = Omit<
  HTMLSelectAttributes,
  "value" | "children"
> &
  SelectContentProps & {
    /**
     * The selected value: a string, or the selected strings when `multiple`.
     * Bindable.
     */
    value?: string | string[];
  };
