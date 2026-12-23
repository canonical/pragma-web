import type { AriaAttributes } from "svelte/elements";
import type { RichChoiceOption } from "../../types.js";

export interface OptionProps<Value extends string = string> {
  /** Field name shared by every option input in the group. */
  name: string;
  /** Native input type backing the option (radios or checkboxes). */
  type: "checkbox" | "radio";
  /** The option to render. */
  option: RichChoiceOption<Value>;
  /** Whether this option is selected. Bindable. */
  checked?: boolean;
  /** Whether this option is disabled. */
  disabled: boolean;
  /** Whether a choice in the radio group is required. */
  required?: boolean;
  /** Invalid state forwarded to checkbox options. */
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  /** Error message ID forwarded to checkbox options. */
  "aria-errormessage"?: AriaAttributes["aria-errormessage"];
  /** Description/error IDs forwarded to checkbox options. */
  "aria-describedby"?: AriaAttributes["aria-describedby"];
}
