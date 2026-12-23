import { useEffect, useMemo } from "react";
import { type RegisterOptions, useFormContext } from "react-hook-form";

import {
  useFieldAriaProperties,
  useFieldError,
} from "../../../utils/hooks/index.js";
import messages from "../messages.js";

type UseFieldWrapperOptions = {
  label?: string;
  isOptional?: boolean;
  /** Whether the field renders a description, so the input may reference it. */
  hasDescription?: boolean;
  userRegisterProps?: RegisterOptions;
  nestedRegisterProps?: RegisterOptions;
  unregisterOnUnmount?: boolean;
};

const EMPTY_REGISTER_OPTIONS: RegisterOptions = {};

/**
 * Hook to provide field wrapper utilities
 * @param name - The name of the field
 * @param options - Additional options
 */
const useFieldWrapper = (
  name: string,
  options: UseFieldWrapperOptions = {},
) => {
  const {
    label,
    isOptional = false,
    hasDescription = false,
    userRegisterProps = EMPTY_REGISTER_OPTIONS,
    nestedRegisterProps = EMPTY_REGISTER_OPTIONS,
    unregisterOnUnmount = true,
  } = options;

  const fieldError = useFieldError(name);

  const isError = !!fieldError;

  // Optionality is the source of truth for required-ness (see `registerProps`
  // below, which maps `!isOptional` to RHF's `required` rule).
  const ariaProps = useFieldAriaProperties(
    name,
    isError,
    !isOptional,
    hasDescription,
  );

  const registerProps = useMemo(() => {
    const props: RegisterOptions = {};
    // We take advantage of the declaration of optionality to map to the required prop
    if (!isOptional) {
      props.required = {
        value: true,
        message: messages.required(label || name),
      };
    }
    return {
      // Explicitly clear `required` when optional so toggling `isOptional`
      // from `false` to `true` removes the previously registered RHF rule.
      required: false,
      ...nestedRegisterProps,
      ...props,
      ...userRegisterProps,
    };
  }, [name, isOptional, label, nestedRegisterProps, userRegisterProps]);

  const { unregister } = useFormContext();

  // biome-ignore lint/correctness/useExhaustiveDependencies: Comparing the `name` suffices
  useEffect(
    () => () => (unregisterOnUnmount ? unregister(name) : undefined),
    [name],
  );

  return {
    fieldError,
    isError,
    ariaProps,
    registerProps,
  };
};
export default useFieldWrapper;
