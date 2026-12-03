/* @canonical/generator-ds 0.9.0-experimental.4 */
import type React from "react";
import type { LabelProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds field-label";

/** Labels whose row already owns the text seat: a toggle's inline label and a
 * choice option's label. */
const rowSeatedClassNames = ["field-toggle-inline-label", "field-choice-label"];

/** Placeholder for internationalized messages */
const defaultMessages = {
  optional: () => "optional",
};

/**
 * description of the Label component
 * @returns {React.ReactElement} - Rendered Label
 *
 * `import { Label } from "@canonical/react-ds-global-form";`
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
  // Root-size label text sits on the root text seat (SP-16), standalone or
  // in a field, unless its row owns the seat.
  const isRowSeated = className
    ?.split(/\s+/)
    .some((name) => rowSeatedClassNames.includes(name));

  return (
    <Element
      id={id}
      style={style}
      htmlFor={Element === "label" ? htmlFor : undefined}
      data-required={markRequired || undefined}
      className={[
        componentCssClassName,
        !isRowSeated && "spacing-text-seat",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children || name}
      {showOptionalSuffix && (
        <span className="optional"> ({messages.optional()})</span>
      )}
    </Element>
  );
};

/**
 * @implements ds:global.subcomponent.field-label
 */
export default Label;
