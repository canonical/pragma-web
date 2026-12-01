import {
  readProviderHost,
  spellWireKey,
  spellWireValues,
} from "@canonical/dataviews-core/bindings";
import { Button } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import {
  useHydrationFocusHandoff,
  useIsHydrated,
} from "../../../../../../../../../hooks/index.js";
import { hasDestinations } from "../../../../../../../../../utils/index.js";
import { useDataViewsRoot } from "../../../../../../../hooks/index.js";
import { spellCommandHref } from "../../../../../../utils/index.js";
import type { FurtherConjunctProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds data-views-filters-further-conjunct";

/**
 * One further conjunct, read-only, with a Clear removing it alone: a link
 * and hidden inputs under its own ordinal before scripts, a button after.
 *
 * @implements ds:apps.subcomponent.data_views_filters-further_conjunct
 */
export default function FurtherConjunct({
  field,
  operator,
  nth,
  ordinal,
  operands,
  phrase,
  host,
  onLeave,
  className,
  ...rest
}: FurtherConjunctProps): ReactElement {
  const { provider, messages } = useDataViewsRoot("DataViewsFilters");
  const hydrated = useIsHydrated();
  const { link, button } = useHydrationFocusHandoff(hydrated);
  const values = spellWireValues({ field, operator, operands });
  // Presence reads as a phrase of its own, never as the value a link
  // spells it with: the phrase is the field's label.
  const name =
    operator === "isSet"
      ? messages.operatorPhrase({ operator, operands, label: phrase })
      : messages.filterAlso({ phrase, values });
  const renderClear = (): ReactElement | null => {
    if (hydrated) {
      return (
        <Button
          ref={button}
          type="button"
          importance="tertiary"
          className="clear"
          onClick={() => {
            host.removePredicate(field, operator, nth);
            // The row leaves with the conjunct it showed.
            onLeave();
          }}
        >
          {messages.clearFilter(name)}
        </Button>
      );
    }
    // Where the Clear leads without scripts: the query the core's own
    // removal makes of the applied one, so the link and the button arrive
    // at one place.
    const destination = spellCommandHref(provider.store.query, {
      kind: "removePredicate",
      field,
      operator,
      nth,
    });
    return destination === null ? null : (
      <a ref={link} className="clear" href={destination}>
        {messages.clearFilter(name)}
      </a>
    );
  };
  return (
    <li
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <span className="conjunct">{name}</span>
      {/* Carried only where a GET form submits them. */}
      {hasDestinations(readProviderHost(provider)) &&
        values.map((value) => (
          <input
            key={value}
            type="hidden"
            name={spellWireKey(field, operator, ordinal)}
            value={value}
          />
        ))}
      {renderClear()}
    </li>
  );
}
