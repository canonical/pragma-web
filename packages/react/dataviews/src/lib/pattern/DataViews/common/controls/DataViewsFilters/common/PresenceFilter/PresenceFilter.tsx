import {
  readProviderHost,
  spellWireKey,
  spellWireValues,
} from "@canonical/dataviews-core/bindings";
import { type ReactElement, useId, useState } from "react";
import { useIsHydrated } from "../../../../../../../hooks/index.js";
import {
  hasDestinations,
  spellCount,
} from "../../../../../../../utils/index.js";
import {
  useDataViewsRoot,
  useFilterHandle,
} from "../../../../../hooks/index.js";
import { PRESENCE_CHOICES } from "../../../../constants.js";
import type { PresenceFilterProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds data-views-filters-presence";

/**
 * One presence filter: a group of three radios, any record, records that
 * hold a value, and records that hold none. Choosing either restriction
 * applies it; choosing Any removes it. The radios are named as the wire
 * spells presence, and each value is what the encoder writes, so a GET
 * submission is the same clause and Any submits none. Arrow keys move
 * within the group natively, choosing each radio they reach. An undeclared
 * presence restriction is offered only while it stands, and only for
 * removal; once Any removes it, the group stays while focus is inside it,
 * so arrow keys never lose their place, and leaves when focus does. The
 * group says whether it holds focus, so its parent keeps it in place
 * meanwhile. Beside "Has a value" is how many matching records hold one,
 * from the facet, describing that radio while a facet answers the applied
 * query.
 *
 * @implements ds:apps.subcomponent.data_views_filters-presence_filter
 */
export default function PresenceFilter({
  handle,
  count,
  label,
  field: fieldName,
  declared,
  onHold,
  className,
  ...rest
}: PresenceFilterProps): ReactElement | null {
  const { provider, messages } = useDataViewsRoot("DataViewsFilters");
  // Named for the wire only where a GET form submits it; radios group by
  // their name, so once scripts run they take one of the control's own.
  const named = hasDestinations(readProviderHost(provider));
  const hydrated = useIsHydrated();
  const groupName = useId();
  const field = useFilterHandle(handle);
  const countId = useId();
  // Whether focus is inside the group, which keeps it while it is.
  const [holding, setHolding] = useState(false);
  const applied = field.applied.kind === "value" ? field.applied.value : null;
  if (!declared && applied === null && !holding) {
    return null;
  }
  const spelled = count === null ? null : spellCount(count, messages);
  return (
    <fieldset
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      onFocus={() => {
        setHolding(true);
        onHold(true);
      }}
      onBlur={(event) => {
        // Focus moving between the radios stays inside the group.
        if (event.currentTarget.contains(event.relatedTarget)) {
          return;
        }
        setHolding(false);
        onHold(false);
      }}
    >
      <legend className="legend">{label}</legend>
      {PRESENCE_CHOICES.map((choice) => (
        <div key={String(choice.applied)} className="option">
          <label>
            <input
              type="radio"
              name={
                named
                  ? spellWireKey(fieldName, "isSet")
                  : hydrated
                    ? groupName
                    : undefined
              }
              value={
                choice.applied === null
                  ? ""
                  : spellWireValues({
                      field: fieldName,
                      operator: "isSet",
                      operands: [choice.applied],
                    }).join("")
              }
              checked={applied === choice.applied}
              // Undeclared, the restriction may only be removed: the other
              // would be one the source never offered.
              disabled={
                !declared &&
                choice.applied !== null &&
                choice.applied !== applied
              }
              aria-describedby={
                choice.applied === true && spelled !== null
                  ? countId
                  : undefined
              }
              onChange={() => {
                if (choice.applied === null) {
                  // The group stays while focus is inside it, so a radio
                  // arrow keys reach keeps focus.
                  field.clear();
                  return;
                }
                field.set([choice.applied]);
              }}
            />
            {messages[choice.message]}
          </label>
          {choice.applied === true && spelled !== null ? (
            <span id={countId} className="count">
              {spelled}
            </span>
          ) : null}
        </div>
      ))}
    </fieldset>
  );
}
