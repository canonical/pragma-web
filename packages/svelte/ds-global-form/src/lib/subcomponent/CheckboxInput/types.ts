import type { HTMLInputAttributes } from "svelte/elements";

/** Props for the presentational Checkbox input. */
export type CheckboxInputProps = Omit<HTMLInputAttributes, "type"> & {
  /** Whether the checkbox is checked. Bindable. */
  checked?: boolean;
  /**
   * The values of the checked checkboxes of a group: the checkbox is checked
   * while it holds `value`, and checking or unchecking it adds or removes
   * `value`. Start it as an array; `checked` is ignored while it is set.
   * Bindable.
   */
  group?: string[];
};
