import { type ReactElement, useId } from "react";
import { useDataViewsRoot } from "../../../../../hooks/index.js";
import { FilterAction } from "../FilterAction/index.js";
import type { LinkRefusalsProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/LinkRefusals/styles.css";

const componentCssClassName = "ds data-views-filters-link-refusals";

/**
 * What a followed link asked for and did not get, each with its reason and,
 * where it holds the query back, its Clear. The list is named by its label.
 *
 * @implements ds:apps.subcomponent.data_views_filters-link_refusals
 */
export default function LinkRefusals({
  refusals,
  filters,
  className,
  ...rest
}: LinkRefusalsProps): ReactElement {
  const { messages } = useDataViewsRoot("DataViewsFilters");
  const labelId = useId();
  return (
    <div
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <p id={labelId} className="label">
        {messages.linkRefusals}
      </p>
      <ul className="list" aria-labelledby={labelId}>
        {refusals.map(({ id, text, clear }) => (
          <li key={id}>
            <span className="reason">{text}</span>
            {clear === null ? null : (
              <FilterAction
                action={clear}
                onChoose={filters.choose}
                className="clear"
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
