/* @canonical/generator-ds 0.9.0-experimental.9 */
import type React from "react";
import type { ResetButtonProps } from "./types.js";
import "./styles.css";
import { Button, Icon } from "@canonical/react-ds-global";
import defaultMessages from "../../messages.js";

const componentCssClassName = "ds combobox-reset-button";

/**
 * description of the ResetButton component
 * @returns {React.ReactElement} - Rendered ResetButton
 *
 * `import { ResetButton } from "@canonical/react-ds-global-form";`
 */
const ResetButton = ({
  id,
  className,
  messages = defaultMessages,
  style,
  disabled,
  onClick,
}: ResetButtonProps): React.ReactElement => {
  return (
    <Button
      id={id}
      style={style}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      aria-label={messages.reset()}
      type="button"
      disabled={disabled}
      onClick={onClick}
    >
      {/* Decorative: the button is named by aria-label. */}
      <Icon icon="close" />
    </Button>
  );
};

export default ResetButton;
