import type { ComponentProps } from "react";
import type { EntityViewProps } from "../../types.js";

export type EntityArticleProps = EntityViewProps &
  Omit<ComponentProps<"div">, keyof EntityViewProps>;
