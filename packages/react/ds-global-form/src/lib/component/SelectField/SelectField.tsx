import type { ReactElement } from "react";
import bindField from "../../common/bindField/index.js";
import withWrapper from "../../common/Wrapper/withWrapper.js";
import { SelectInput } from "../../subcomponent/SelectInput/index.js";
import type { SelectFieldComponentProps, SelectFieldProps } from "./types.js";

type SelectFieldComponent = <Value extends string = string>(
  props: SelectFieldComponentProps<Value>,
) => ReactElement | null;

/**
 * SelectInput bound to react-hook-form, wrapped with field chrome
 * (label, description, error) and middleware/conditional-display support.
 *
 * `import { SelectField } from "@canonical/react-ds-global-form";`
 *
 * @implements ds:global.component.select_field
 */
export default withWrapper<SelectFieldProps>(
  bindField<SelectFieldProps>(SelectInput, "native"),
) as SelectFieldComponent;
