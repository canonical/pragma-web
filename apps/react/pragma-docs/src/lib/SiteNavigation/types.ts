import type { HTMLAttributes } from "react";

export type SiteNavigationProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
>;
