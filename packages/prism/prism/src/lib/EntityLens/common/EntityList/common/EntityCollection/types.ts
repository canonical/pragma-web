import type { ComponentProps } from "react";
import type { EntityRow } from "../../../../types.js";

type EntityCollectionOwnProps = {
  /** The list's name, read by assistive technology. */
  readonly label: string;
  /** The page's things. */
  readonly rows: readonly EntityRow[];
};

export type EntityCollectionProps = EntityCollectionOwnProps &
  Omit<ComponentProps<"div">, keyof EntityCollectionOwnProps>;
