import type { ToggleChromeProps } from "../../common/types.js";
import type { CheckboxInputProps } from "../../subcomponent/CheckboxInput/types.js";

/**
 * Props for the CheckboxField: toggle chrome plus the CheckboxInput props. `value` is the
 * checked state; at least one of `label`/`controlLabel` is required.
 */
export type CheckboxFieldProps = ToggleChromeProps &
  Omit<
    CheckboxInputProps,
    "id" | "class" | "style" | "name" | "checked" | "value" | "group"
  > & {
    /** Whether the control is checked. Bindable. */
    value?: boolean;
    /**
     * The value the checkbox posts when checked, and adds to `group`.
     * Default: the browser's "on".
     */
    controlValue?: string;
    /**
     * The values of the checked checkboxes of a group sharing one `name`:
     * checking this one adds its `controlValue`, unchecking it removes it, and
     * hiding it removes it. Start it as an array; `value` is ignored while it
     * is set. Bindable.
     */
    group?: string[];
  };
