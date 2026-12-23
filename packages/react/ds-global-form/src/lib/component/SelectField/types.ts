import type { InputProps, WrappedComponentProps } from "../../common/types.js";
import type {
  SelectContentProps,
  SelectInputProps,
} from "../../subcomponent/SelectInput/index.js";

/** Props for the react-hook-form-bound Select field (presentational + binding). */
export type SelectFieldProps<Value extends string = string> = InputProps<
  SelectInputProps<Value>
>;

/**
 * Public props of SelectField: preserves the `options` vs `children` union
 * across `withWrapper`'s `Omit`.
 */
export type SelectFieldComponentProps<Value extends string = string> = Omit<
  WrappedComponentProps<SelectFieldProps<NoInfer<Value>>>,
  "Component" | "options" | "children" | "value" | "defaultValue"
> &
  SelectContentProps<Value> & {
    /** Selected value (a single value, or an array when `multiple`). */
    value?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
    /** Initial selected value for an uncontrolled select. */
    defaultValue?: NoInfer<Value> | readonly (NoInfer<Value> | undefined)[];
  };
