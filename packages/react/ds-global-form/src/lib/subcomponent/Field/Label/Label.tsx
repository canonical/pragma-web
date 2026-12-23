/* @canonical/generator-ds 0.9.0-experimental.4 */
import type React from "react";
import type { LabelProps } from "./types.js";
import "@canonical/styles-ds-global-form/subcomponent/Field/Label/styles.css";

const componentCssClassName = "ds field-label";

/** Placeholder for internationalized messages */
const defaultMessages = {
  optional: () => "optional",
};

/**
 * The label of a field: names the input and carries its required/optional
 * marking. Part of the Field chrome, exported tree-shakeably as `FieldLabel`
 * and attached on `Field` as `Field.Label`.
 *
 * @returns {React.ReactElement} - Rendered Label
 *
 * `import { Field, FieldLabel } from "@canonical/react-ds-global-form";`
 */
const Label = ({
  id,
  children,
  className,
  style,
  name,
  isOptional,
  requiredIndicator = "required",
  messages = defaultMessages,
  htmlFor,
  tag: Element = "label",
  isHidden = false,
}: LabelProps): React.ReactElement => {
  // "required" mode marks the required fields, "optional" marks the optional
  // ones. The required marker (default "*") is drawn as a CSS `::after`
  // pseudo-element keyed off `data-required`, NOT as text: that keeps it out of
  // the label's accessible name (a screen reader would otherwise announce
  // "Email asterisk" — the required state is conveyed by `aria-required` on the
  // input instead). The "(optional)" suffix IS real text, since it's
  // informational and belongs in the accessible name.
  const markRequired = requiredIndicator === "required" && !isOptional;
  const showOptionalSuffix = requiredIndicator === "optional" && isOptional;

  return (
    <Element
      id={id}
      style={style}
      htmlFor={Element === "label" ? htmlFor : undefined}
      data-required={markRequired || undefined}
      data-hidden={isHidden || undefined}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {children || name}
      {showOptionalSuffix && (
        <span className="optional"> ({messages.optional()})</span>
      )}
    </Element>
  );
};

Label.displayName = "Field.Label";

/**
 * @implements ds:global.subcomponent.field-label
 */
export default Label;
