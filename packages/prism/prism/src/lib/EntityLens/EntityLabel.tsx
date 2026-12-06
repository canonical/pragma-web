import {
  useDataViewsCell,
  useDataViewsValue,
} from "@canonical/dataviews-react";
import type { ReactElement } from "react";
import { Chip } from "../Chip/index.js";
import entities from "./entities.js";

/** The label cell of the list's table: the thing's chip, linked to its page. */
export default function EntityLabel(): ReactElement {
  const { record } = useDataViewsCell(entities);
  const row = useDataViewsValue(record);

  return <Chip node={row.node} />;
}
