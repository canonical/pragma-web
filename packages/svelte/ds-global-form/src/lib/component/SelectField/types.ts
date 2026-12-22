import type { FieldChromeProps } from "../../common/types.js";
import type { SelectInputProps } from "../../subcomponent/SelectInput/types.js";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/** Props for the SelectField: field chrome plus the SelectInput props. */
export type SelectFieldProps<Value extends string = string> = FieldChromeProps &
  DistributiveOmit<
    SelectInputProps<Value>,
    "id" | "class" | "style" | "name"
  > & {
    /** Where the description sits: above the control or below it. */
    descriptionPosition?: "leading" | "trailing";
  };
