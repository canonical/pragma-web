import { type ReactElement, useId } from "react";
import { useIsHydrated } from "../../../../../../../hooks/index.js";
import type { PresenceFilterProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/PresenceFilter/styles.css";

const componentCssClassName = "ds data-views-filters-presence";

/**
 * One presence filter: a group of three radios, any record, records that
 * hold a value, and records that hold none. Arrow keys move within it
 * natively, choosing each radio they reach.
 *
 * @implements ds:apps.subcomponent.data_views_filters-presence_filter
 */
export default function PresenceFilter({
  control,
  filters,
  className,
  ...rest
}: PresenceFilterProps): ReactElement {
  const hydrated = useIsHydrated();
  const baseId = useId();
  // Radios group by their name, so without an address they take one of their
  // own once scripts run; before, nothing may be submitted.
  const name = control.name ?? (hydrated ? baseId : undefined);
  return (
    <fieldset
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <legend className="legend">{control.label}</legend>
      {control.choices.map(
        ({ id, label, value, checked, disabled, count }, place) => {
          const countId = `${baseId}-count-${place}`;
          return (
            <div key={id} className="option">
              <label>
                <input
                  type="radio"
                  name={name}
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
    </fieldset>
  );
}
