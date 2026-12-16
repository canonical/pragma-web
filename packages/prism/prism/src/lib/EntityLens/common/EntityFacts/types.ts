import type { ComponentProps } from "react";
import type { EntityViewProps } from "../../types.js";

export type EntityFactsProps = EntityViewProps &
  Omit<ComponentProps<"div">, keyof EntityViewProps>;
