import { useDataViews, useDataViewsValue } from "@canonical/dataviews-react";
import type { ReactElement } from "react";
import { Card } from "../../../../../../../Card/index.js";
import entities from "../../../../../../entities.js";
import type { EntityCardsProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-cards";

/** The page's things on the page's grid, one card each. */
export default function EntityCards({
  label,
  className,
  ...props
}: EntityCardsProps): ReactElement {
  const { rows } = useDataViews(entities);
  const { entries } = useDataViewsValue(rows);

  return (
    <ul
      aria-label={label}
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {entries.map(({ id, record }) => (
        <li key={id}>
          <Card node={record.node} />
        </li>
      ))}
    </ul>
  );
}
