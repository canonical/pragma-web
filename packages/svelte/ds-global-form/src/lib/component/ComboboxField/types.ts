import type { FieldChromeProps } from "../../common/types.js";
import type { ComboboxInputProps } from "../../subcomponent/ComboboxInput/types.js";

/** Props for ComboboxField: field chrome plus ComboboxInput props. */
export type ComboboxFieldProps<Value extends string = string> =
  FieldChromeProps &
    Omit<ComboboxInputProps<Value>, "id" | "class" | "style"> & {
      /** Where the description sits: above the control or below it. */
      descriptionPosition?: "leading" | "trailing";
    };
