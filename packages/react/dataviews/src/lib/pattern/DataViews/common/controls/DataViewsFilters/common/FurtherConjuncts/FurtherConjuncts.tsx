import type { ReactElement } from "react";
import { FurtherConjunct } from "./common/index.js";
import type { FurtherConjunctsProps } from "./types.js";

const componentCssClassName = "ds data-views-filters-further-conjuncts";

/**
 * The conjuncts at a filter's address beyond the one its control edits, a
 * read-only row each.
 *
 * @implements ds:apps.subcomponent.data_views_filters-further_conjuncts
 */
export default function FurtherConjuncts({
  conjuncts,
  filters,
  className,
  ...rest
}: FurtherConjunctsProps): ReactElement {
  return (
    <ul
      {...rest}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {conjuncts.map((conjunct) => (
        <FurtherConjunct
          key={conjunct.id}
          conjunct={conjunct}
          filters={filters}
        />
      ))}
    </ul>
  );
}
