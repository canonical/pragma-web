import type { HTMLInputAttributes } from "svelte/elements";

/** Props for the presentational Radio input. */
export type RadioInputProps = Omit<HTMLInputAttributes, "type"> & {
  /** Whether the radio is selected. Bindable. */
  checked?: boolean;
  /**
   * The selected value of a radio group: the radio is selected while it
   * equals `value`, and selecting it sets it to `value`. Start it as a
   * string, empty when nothing is selected; `checked` is ignored while it is
   * set. Bindable.
   */
  group?: string;
};
