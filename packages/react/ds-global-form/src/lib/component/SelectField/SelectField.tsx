import type { FC } from "react";
import bindField from "../../common/bindField/index.js";
import type { WrappedComponentProps } from "../../common/types.js";
import withWrapper from "../../common/Wrapper/withWrapper.js";
import {
  type SelectContentProps,
  SelectInput,
} from "../../subcomponent/SelectInput/index.js";
import type { SelectFieldProps } from "./types.js";

/**
 * Public props of SelectField: preserves the `options` vs `children` union
 * across `withWrapper`'s `Omit`.
 */
type SelectFieldComponentProps = Omit<
  WrappedComponentProps<SelectFieldProps>,
  "Component" | "options" | "children"
> &
  SelectContentProps;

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
) as FC<SelectFieldComponentProps>;
