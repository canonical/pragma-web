import { useDataViews, useDataViewsValue } from "@canonical/dataviews-react";
import type { ReactElement } from "react";
import { Card } from "../Card/index.js";
import entities from "./entities.js";

const componentCssClassName = "prism-entity-cards";

/** The list's things on the page's grid, one card each. */
export default function EntityCards({
  label,
}: {
  readonly label: string;
}): ReactElement {
  const { rows } = useDataViews(entities);
  const { entries } = useDataViewsValue(rows);

  return (
    <ul aria-label={label} className={componentCssClassName}>
      {entries.map(({ id, record }) => (
        <li className={`${componentCssClassName}-item`} key={id}>
          <Card node={record.node} />
        </li>
      ))}
    </ul>
  );
}
