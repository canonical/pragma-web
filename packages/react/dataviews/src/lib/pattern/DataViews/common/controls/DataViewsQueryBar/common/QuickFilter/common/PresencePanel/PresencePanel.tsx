import { RadioInput } from "@canonical/react-ds-global-form";
import type { ReactElement } from "react";
import { useId } from "react";
import { useIsHydrated } from "../../../../../../../../../hooks/index.js";
import type { PresencePanelProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/QuickFilter/common/PresencePanel/styles.css";

const componentCssClassName = "ds data-views-quick-filter-presence";

/**
 * A presence's panel: a group of three radios, any record, records that
 * hold a value, and records that hold none. Choosing one commits it at
 * once, one transition; Any removes the field's presence clause. Arrow keys
 * move within the group natively, choosing each radio they reach.
 */
export default function PresencePanel({
  filter,
  filters,
  className,
  ...rest
}: PresencePanelProps): ReactElement {
  const hydrated = useIsHydrated();
  // Radios group by their name: without the wire's, a name of the panel's
  // own, once scripts run, so the arrow keys move within the group.
  const groupName = useId();
  const choiceId = useId();
  const rootClassName = [componentCssClassName, className]
    .filter(Boolean)
    .join(" ");
  if (filter.emptyText !== null) {
    return (
      <p {...rest} className={rootClassName}>
        {filter.emptyText}
      </p>
    );
  }

  return (
    <fieldset {...rest} className={rootClassName}>
      <legend className="legend">{filter.label}</legend>
      {filter.choices.map(({ id, label, current, name, value }) => (
        <label key={id} htmlFor={`${choiceId}${id}`} className="option">
          <RadioInput
            id={`${choiceId}${id}`}
            data-control={id}
            {...(name === null
              ? hydrated
                ? { name: groupName }
                : {}
              : { name, value })}
            checked={current}
            // Once scripts run, only the checked radio takes Tab, so opening
            // the panel lands on it; the arrow keys still reach the others.
            // Before, the browser roves the named group itself, and a radio
            // an arrow key checks must keep its place in the Tab order.
            tabIndex={hydrated && !current ? -1 : undefined}
            onChange={() => filters.choose(id)}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
