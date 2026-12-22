import { Icon } from "@canonical/react-ds-global";
import { type ComponentProps, forwardRef, type ReactElement } from "react";
import type { Option, OptionGroup, SelectOption } from "../types.js";
import type { SelectInputProps } from "./types.js";
import "@canonical/styles-ds-global-form/subcomponent/SelectInput/styles.css";

const componentCssClassName = "ds input select chrome";

const isOptionGroup = <Value extends string>(
  entry: SelectOption<Value>,
): entry is OptionGroup<Option<Value>> => "options" in entry;

const renderOption = <Value extends string>(
  option: Option<Value>,
): ReactElement => (
  <option
    key={option.value}
    value={option.value}
    disabled={option.disabled}
    lang={option.lang}
  >
    {option.label}
  </option>
);

type SelectInputComponent = {
  <Value extends string = string>(props: SelectInputProps<Value>): ReactElement;
  displayName?: string;
};

/**
 * Presentational select input — pure markup, no react-hook-form.
 *
 * Usable standalone (controlled via `value`/`onChange`, or uncontrolled) or via
 * the field tier, which spreads react-hook-form's `register()` result onto it.
 * Accepts flat `Option`s, grouped `OptionGroup`s, or custom `children`.
 * @returns {ReactElement} - Rendered Select
 *
 * `import { SelectInput } from "@canonical/react-ds-global-form";`
 *
 * @implements ds:global.subcomponent.select_input
 */
export const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(
  function SelectInput(
    { id, className, style, options = [], children, ...nativeProps },
    ref,
  ): ReactElement {
    return (
      <div
        style={style}
        className={[componentCssClassName, className].filter(Boolean).join(" ")}
      >
        {/* `id` goes on the <select> (not the wrapper) so the Field label's
         * `htmlFor` targets a labelable element. */}
        <select
          id={id}
          className="p"
          ref={ref}
          {...(nativeProps as Omit<
            ComponentProps<"select">,
            "options" | "children"
          >)}
        >
          {children !== undefined
            ? children
            : options.map((entry) =>
                isOptionGroup(entry) ? (
                  <optgroup
                    key={`group:${entry.label}`}
                    label={entry.label}
                    disabled={entry.disabled}
                  >
                    {entry.options.map(renderOption)}
                  </optgroup>
                ) : (
                  renderOption(entry)
                ),
              )}
        </select>
        {/* A <select> is a replaced element — no ::before/::after, no children
         * — so the chevron overlays it as a grid sibling in the wrapper. */}
        {!nativeProps.multiple && (
          <Icon icon="chevron-down" className="chevron" />
        )}
      </div>
    );
  },
) as SelectInputComponent;

export default SelectInput;
