import { forwardRef, type ReactElement } from "react";
import type { TextInputProps } from "./types.js";
import "./styles.css";

const componentCssClassName =
  "ds input text chrome spacing-control-seat stroke-paint stroke-paint-overlay stroke-block-end focus-within";

/**
 * Presentational text input — pure markup, no react-hook-form.
 *
 * Usable standalone (controlled via `value`/`onChange`, or uncontrolled) or via
 * the field tier, which spreads react-hook-form's `register()` result onto it.
 * The `id` goes on the native `<input>`, not the chrome wrapper, so a
 * `<label for>` names and focuses the real control.
 * @returns {ReactElement} - Rendered Text
 *
 * `import { TextInput } from "@canonical/react-ds-global-form";`
 *
 * @implements ds:global.subcomponent.text_input
 */
export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput(
    {
      id,
      className,
      style,
      inputType = "text",
      prefix,
      suffix,
      ...nativeProps
    },
    ref,
  ): ReactElement {
    return (
      <div
        style={style}
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
      >
        {prefix && <span className="prefix">{prefix}</span>}
        <input id={id} type={inputType} ref={ref} {...nativeProps} />
        {suffix && <span className="suffix">{suffix}</span>}
      </div>
    );
  },
);

export default TextInput;
