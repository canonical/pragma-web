/* @canonical/generator-ds 0.9.0-experimental.4 */
import type React from "react";
import type { DescriptionProps } from "./types.js";
import "./styles.css";

/** Root-size supporting text on the root text seat (SP-16). */
const componentCssClassName = "ds field-description spacing-text-seat";

/**
 * description of the Description component
 * @returns {React.ReactElement} - Rendered Description
 *
 * `import { Description } from "@canonical/react-ds-global-form";`
 */
const Description = ({
  id,
  children,
  className,
  style,
}: DescriptionProps): React.ReactElement => {
  return (
    <p
      id={id}
      style={style}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {children}
    </p>
  );
};

/**
 * @implements ds:global.subcomponent.field-description
 */
export default Description;
