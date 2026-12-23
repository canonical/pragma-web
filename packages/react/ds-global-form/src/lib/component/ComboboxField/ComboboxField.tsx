import type { ReactElement } from "react";
import bindField from "../../common/bindField/index.js";
import withWrapper from "../../common/Wrapper/withWrapper.js";
import { ComboboxInput } from "../../subcomponent/ComboboxInput/index.js";
import type {
  ComboboxFieldComponentProps,
  ComboboxFieldProps,
} from "./types.js";

type ComboboxFieldComponent = <Value extends string = string>(
  props: ComboboxFieldComponentProps<Value>,
) => ReactElement | null;

/**
 * The combobox field is used to let users type to filter a long list of
 * predefined options and select one or more of them. It pairs a label, optional
 * guidance, a combobox input with a popover list, and validation text. The
 * popover can show categories, counts, footer actions and an empty state. It
 * suits sets too long to scan comfortably.
 *
 * `import { ComboboxField } from "@canonical/react-ds-global-form";`
 *
 * @implements ds:global.component.combobox_field
 */
export default withWrapper<ComboboxFieldProps>(
  bindField<ComboboxFieldProps>(ComboboxInput, "controlled"),
) as ComboboxFieldComponent;
