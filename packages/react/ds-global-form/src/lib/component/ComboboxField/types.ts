import type { InputProps, WrappedComponentProps } from "../../common/types.js";
import type { ComboboxInputProps } from "../../subcomponent/ComboboxInput/index.js";
import type { ComboboxItem } from "../../subcomponent/ComboboxPopover/index.js";

/** Props for the react-hook-form-bound Combobox field. */
export type ComboboxFieldProps<Value extends string = string> = InputProps<
  ComboboxInputProps<Value>
>;

/** Public props of ComboboxField (wrapped with field chrome and middleware). */
export type ComboboxFieldComponentProps<Value extends string = string> = Omit<
  WrappedComponentProps<ComboboxFieldProps<NoInfer<Value>>>,
  "Component" | "options"
> & {
  /** Options and/or category groups available to filter and choose from. */
  options: readonly ComboboxItem<Value>[];
};
