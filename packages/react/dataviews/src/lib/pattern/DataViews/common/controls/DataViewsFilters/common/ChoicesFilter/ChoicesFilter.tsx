import { type ReactElement, useId } from "react";
import { FilterAction } from "../FilterAction/index.js";
import type { ChoicesFilterProps } from "./types.js";

const componentCssClassName = "ds data-views-filters-choices";

/**
 * One closed-set filter: a checkbox per option with its count, and the
 * switch that turns the set into the other.
 *
 * @implements ds:apps.subcomponent.data_views_filters-choices_filter
 */
export default function ChoicesFilter({
  control,
  filters,
  className,
  ...rest
}: ChoicesFilterProps): ReactElement {
  const baseId = useId();
  return (
    <fieldset
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <legend className="legend">{control.label}</legend>
      {control.options.map(
        ({ id, label, value, checked, disabled, count }, place) => {
          const countId = `${baseId}-count-${place}`;
          return (
            <div key={id} className="option">
              <label>
                <input
                  type="checkbox"
                  name={control.name ?? undefined}
                  value={value}
                  checked={checked}
                  disabled={disabled}
                  aria-describedby={count === null ? undefined : countId}
                  data-control={id}
                  onChange={() => filters.choose(id)}
                />
                {label}
              </label>
              {count === null ? null : (
                <span id={countId} className="count">
                  {count}
                </span>
              )}
            </div>
          );
        },
      )}
      {control.switch === null ? null : (
        <FilterAction
          action={control.switch}
          onChoose={filters.choose}
          className="switch"
        />
      )}
    </fieldset>
  );
}
