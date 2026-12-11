import type { ComponentProps } from "react";
import type { EntityListSearch } from "../../types.js";

type EntityListOwnProps = {
  /** The lens's list route, which the page links point to. */
  readonly name: string;
  /** The lens's label, the list's heading. */
  readonly label: string;
  /** The class whose things are listed. */
  readonly classId: string;
  /** Which page the address asks for. */
  readonly search: EntityListSearch;
};

export type EntityListProps = EntityListOwnProps &
  Omit<ComponentProps<"section">, keyof EntityListOwnProps>;
