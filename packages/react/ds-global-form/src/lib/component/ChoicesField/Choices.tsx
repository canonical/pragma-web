/* @canonical/generator-ds 0.9.0-experimental.9 */
import type React from "react";
import { Option } from "./common/index.js";
import type { ChoicesPresentationProps } from "./types.js";
import "@canonical/styles-ds-global-form/component/ChoicesField/styles.css";

const componentCssClassName = "ds form-choices";

/**
 * Plain-label option group (radios or checkboxes) with inline/stacked layout.
 * Controlled and form-agnostic: the selected value(s) flow in via `value` and
 * out via `onChange` (a single value for radios, an array for checkboxes).
 * Each option is rendered by the `Option` subcomponent (common/Option); an
 * option's `description`, when given, renders as muted text beneath its label
 * in every layout.
 * @returns {React.ReactElement} - Rendered Choices
 *
 * `import { Choices } from "@canonical/react-ds-global-form";`
 */
export const Choices = <Value extends string = string>({
  id,
  className,
  style,
  name,
  isMultiple = false,
  disabled = false,
  required,
  layout = "inline",
  columns,
  options,
  value,
  onChange,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  "aria-errormessage": ariaErrorMessage,
  ...rest
}: ChoicesPresentationProps<Value>): React.ReactElement => {
  const type = isMultiple ? "checkbox" : "radio";

  // In the "columns" layout the column count drives a CSS grid; the variable is
  // unused (and so left unset) in the other layouts.
  const layoutStyle =
    layout === "columns" && columns
      ? ({
          ...style,
          "--choices-columns": columns,
        } as React.CSSProperties)
      : style;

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
      style={layoutStyle}
      className={[componentCssClassName, layout, className]
        .filter(Boolean)
        .join(" ")}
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
            required={required}
            aria-invalid={ariaInvalid}
            aria-errormessage={ariaErrorMessage}
            aria-describedby={ariaErrorMessage}
            onChange={handleChange}
          />
        );
      })}
    </fieldset>
  );
};

export default Choices;
