import type { ReactElement } from "react";
import { FilterAction } from "../../../FilterAction/index.js";
import type { FurtherConjunctProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/FurtherConjuncts/common/FurtherConjunct/styles.css";

const componentCssClassName = "ds data-views-filters-further-conjunct";

/**
 * One further conjunct, read-only: what a GET form submits for it, and a
 * Clear that removes it alone.
 *
 * @implements ds:apps.subcomponent.data_views_filters-further_conjunct
 */
export default function FurtherConjunct({
  conjunct: { label, name, values, clear },
  filters,
  className,
  ...rest
}: FurtherConjunctProps): ReactElement {
  return (
    <li
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <span className="conjunct">{label}</span>
      {name === null
        ? null
        : values.map((value) => (
            <input key={value} type="hidden" name={name} value={value} />
          ))}
      <FilterAction
        action={clear}
        onChoose={filters.choose}
        className="clear"
      />
    </li>
  );
}
