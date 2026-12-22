/* @canonical/generator-ds 0.9.0-experimental.9 */
import type React from "react";
import type { BaseInputProps, WrapperProps } from "../types.js";
import { useFieldWrapper } from "./hooks/index.js";

/**
 * InvisibleWrapper component for hidden form inputs.
 * It wraps the specified input component and handles form registration
 * without rendering visible elements like labels or error messages.
 *
 * @param {WrapperProps<ComponentProps>} props - Component props including the Component to wrap and form-related props.
 * @returns {React.ReactElement} - Rendered wrapped component.
 *
 * `import { InvisibleWrapper } from "@canonical/react-ds-global-form";`
 */
const InvisibleWrapper = <ComponentProps extends BaseInputProps>({
  name,
  Component,
  isOptional = true,
  registerProps: userRegisterProps,
  nestedRegisterProps,
  unregisterOnUnmount,
  ...otherProps
}: WrapperProps<ComponentProps>): React.ReactElement => {
  const { registerProps, ariaProps } = useFieldWrapper(name, {
    isOptional,
    userRegisterProps,
    nestedRegisterProps,
    unregisterOnUnmount,
  });

  // Only the id: a hidden input has no label, description or error to
  // reference, so the field's ARIA wiring would point at nothing.
  const componentProps = {
    name,
    registerProps,
    id: ariaProps.input.id,
    ...otherProps,
  } as ComponentProps;

  return <Component {...componentProps} />;
};

export default InvisibleWrapper;
