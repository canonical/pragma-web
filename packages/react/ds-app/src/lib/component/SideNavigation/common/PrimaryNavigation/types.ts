import type { ComponentProps, ReactNode } from "react";

type OwnProps = {
  /** Whether the pane is expanded. Collapsed, it narrows to the rail. */
  expanded?: boolean;
  /** The pane's header, content and footer, in that order. */
  children?: ReactNode;
};

export type PrimaryNavigationProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
