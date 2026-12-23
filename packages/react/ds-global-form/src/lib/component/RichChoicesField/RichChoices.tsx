import type React from "react";
import { Option } from "./common/index.js";
import type { RichChoicesPresentationProps } from "./types.js";
import "@canonical/styles-ds-global-form/component/RichChoicesField/styles.css";

const componentCssClassName = "ds form-rich-choices";

/**
 * Hidden-input fieldset with freely-styled labels (cards, icons, etc.).
 * Controlled and form-agnostic: the selected value(s) flow in via `value` and
 * out via `onChange` (a single value for radios, an array for checkboxes).
 * Each option is rendered by the `Option` subcomponent (common/Option).
 * @returns {React.ReactElement} - Rendered RichChoices
 *
 * `import { RichChoices } from "@canonical/react-ds-global-form";`
 */
export const RichChoices = <Value extends string = string>({
  id,
  className,
  style,
  name,
  isMultiple = false,
  disabled = false,
  required,
  options,
  value,
  onChange,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  "aria-errormessage": ariaErrorMessage,
  ...rest
}: RichChoicesPresentationProps<Value>): React.ReactElement => {
  const type = isMultiple ? "checkbox" : "radio";

  const groupAria = isMultiple
    ? undefined
    : {
        role: "radiogroup",
        "aria-invalid": ariaInvalid,
        "aria-required": ariaRequired,
        "aria-errormessage": ariaErrorMessage,
      };

  return (
    <fieldset
      {...rest}
      id={id}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      {...groupAria}
      style={style}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {options.map((option) => {
        const checked = isMultiple
          ? Array.isArray(value) && value.includes(option.value)
          : value === option.value;
        const handleChange = () => {
          if (isMultiple) {
            const arr = Array.isArray(value)
              ? value.filter((v): v is Value => v !== undefined)
              : [];
            onChange?.(
              arr.includes(option.value)
                ? arr.filter((v) => v !== option.value)
                : [...arr, option.value],
            );
          } else {
            onChange?.(option.value);
          }
        };
        return (
          <Option
            key={option.value}
            name={name}
            type={type}
            option={option}
            checked={checked}
            disabled={disabled || Boolean(option.disabled)}
            required={isMultiple ? undefined : required}
            aria-invalid={isMultiple ? ariaInvalid : undefined}
            aria-errormessage={isMultiple ? ariaErrorMessage : undefined}
            aria-describedby={isMultiple ? ariaErrorMessage : undefined}
            onChange={handleChange}
          />
        );
      })}
    </fieldset>
  );
};

export default RichChoices;
